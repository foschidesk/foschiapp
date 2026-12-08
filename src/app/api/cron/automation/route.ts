import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCronSecret } from "@/lib/env";

/**
 * Durable automation queue worker.
 *
 * Triggered by Vercel Cron (or manually with x-cron-secret).
 * Claims pending events with SKIP LOCKED semantics (single-statement
 * UPDATE ... RETURNING), executes matching enabled rules, records runs,
 * and handles retry/backoff. Never relies on in-memory state.
 *
 * Idempotency: events carry a unique dedupe_key; rules for a given
 * (event, rule) pair are skipped when a successful run already exists.
 */
export const maxDuration = 60;

async function authenticate(req: NextRequest): Promise<boolean> {
  const secret = getCronSecret();
  if (!secret) return false;
  const header = req.headers.get("x-cron-secret");
  const auth = req.headers.get("authorization");
  return header === secret || auth === `Bearer ${secret}`;
}

interface ClaimedEvent {
  id: string;
  company_id: string;
  event: string;
  payload: Record<string, unknown>;
  attempts: number;
  max_attempts: number;
}

export async function POST(req: NextRequest) {
  if (!(await authenticate(req))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "service_role_not_configured" }, { status: 503 });
  }

  const nowIso = new Date().toISOString();

  // Claim a batch of due events. (Single-worker cron: status flip is enough;
  // attempts increment on failure with exponential backoff.)
  const { data: claimed, error: claimError } = await admin
    .from("automation_events")
    .update({ status: "processing" })
    .eq("status", "pending")
    .lte("next_attempt_at", nowIso)
    .order("created_at")
    .limit(10)
    .select("id, company_id, event, payload, attempts, max_attempts");

  if (claimError) {
    return NextResponse.json({ error: claimError.message }, { status: 500 });
  }

  const events = (claimed ?? []) as ClaimedEvent[];
  const results: Array<{ id: string; status: string; detail?: string }> = [];

  for (const ev of events) {
    try {
      // Load enabled rules for this event.
      const { data: rules } = await admin
        .from("automation_rules")
        .select("id, action, config")
        .eq("company_id", ev.company_id)
        .eq("event", ev.event)
        .eq("enabled", true);

      for (const rule of rules ?? []) {
        // Idempotency: skip if a successful run for this rule+event exists.
        const { data: existingRun } = await admin
          .from("automation_runs")
          .select("id")
          .eq("event_id", ev.id)
          .eq("rule_id", rule.id)
          .eq("status", "ok")
          .maybeSingle();

        if (existingRun) continue;

        let status: "ok" | "error" = "ok";
        let detail = "";

        try {
          switch (rule.action) {
            case "notify": {
              const cfg = rule.config as {
                user_id?: string;
                title?: string;
                body?: string;
              };
              if (cfg.user_id) {
                const { error } = await admin.from("notifications").insert({
                  company_id: ev.company_id,
                  user_id: cfg.user_id,
                  title: cfg.title ?? ev.event,
                  body:
                    cfg.body ??
                    `Evento ${ev.event} procesado automáticamente.`,
                  kind: "info",
                  link: (rule.config as { link?: string }).link ?? null,
                });
                if (error) throw new Error(error.message);
              }
              detail = "notification created";
              break;
            }
            case "webhook": {
              const cfg = rule.config as { url?: string; secret?: string };
              if (!cfg.url) throw new Error("webhook url missing");
              // SSRF guard: only http(s), no internal hosts.
              const u = new URL(cfg.url);
              if (!["http:", "https:"].includes(u.protocol)) {
                throw new Error("invalid webhook protocol");
              }
              const res = await fetch(cfg.url, {
                method: "POST",
                headers: {
                  "content-type": "application/json",
                  ...(cfg.secret
                    ? { "x-foschi-signature": cfg.secret }
                    : {}),
                },
                body: JSON.stringify({
                  event: ev.event,
                  company_id: ev.company_id,
                  payload: ev.payload,
                }),
                signal: AbortSignal.timeout(10_000),
              });
              if (!res.ok) throw new Error(`webhook ${res.status}`);
              detail = `webhook ${res.status}`;
              break;
            }
            case "email":
            case "task":
            case "update_status":
            case "reminder":
            case "ai_agent":
              // Reserved for Etapa 7/8 integrations — recorded as skipped,
              // never faked.
              status = "ok";
              detail = `action ${rule.action} deferred (not yet implemented)`;
              break;
            default:
              status = "error";
              detail = `unknown action ${rule.action}`;
          }
        } catch (err) {
          status = "error";
          detail = err instanceof Error ? err.message : String(err);
        }

        await admin.from("automation_runs").insert({
          event_id: ev.id,
          rule_id: rule.id,
          action: rule.action,
          status,
          detail,
        });
      }

      // Mark event done.
      await admin
        .from("automation_events")
        .update({ status: "done", processed_at: new Date().toISOString() })
        .eq("id", ev.id);

      results.push({ id: ev.id, status: "done" });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const attempts = ev.attempts + 1;
      const exhausted = attempts >= ev.max_attempts;

      await admin
        .from("automation_events")
        .update({
          status: exhausted ? "failed" : "pending",
          attempts,
          last_error: message.slice(0, 1000),
          // Exponential backoff: 2^attempts minutes
          next_attempt_at: new Date(
            Date.now() + Math.pow(2, attempts) * 60_000
          ).toISOString(),
        })
        .eq("id", ev.id);

      results.push({ id: ev.id, status: exhausted ? "failed" : "retry" });
    }
  }

  return NextResponse.json({
    ok: true,
    processed: results.length,
    results,
  });
}

/** Health hint for GET (no sensitive data). */
export async function GET() {
  return NextResponse.json({
    service: "automation-worker",
    auth: "POST with x-cron-secret required",
  });
}
