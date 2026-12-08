"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getPublicSupabaseEnv, getAppUrl } from "@/lib/env";
import {
  loginSchema,
  registerSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "@/lib/validations/schemas";
import { fail, ok, type ActionResult } from "@/lib/actions";
import { parseForm } from "@/lib/auth/guards";

function supabaseRequired() {
  return getPublicSupabaseEnv() ? createClient() : Promise.resolve(null);
}

export async function loginAction(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  const parsed = parseForm(loginSchema, formData);
  if (!parsed.ok) return fail("Revisá los campos.", parsed.errors);

  const supabase = await supabaseRequired();
  if (!supabase) return fail("Servicio no configurado.");

  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    // Do not leak whether the account exists.
    if (error.message.toLowerCase().includes("invalid login")) {
      return fail("Email o contraseña incorrectos.");
    }
    if (error.message.toLowerCase().includes("email not confirmed")) {
      return fail("Verificá tu email antes de ingresar. Revisá tu bandeja.");
    }
    return fail("No se pudo iniciar sesión. Intentá nuevamente.");
  }

  const next = formData.get("next");
  const nextPath = typeof next === "string" && next.startsWith("/") ? next : null;
  if (nextPath) redirect(nextPath);

  // No active company yet → onboarding (avoids /admin → /onboarding hop
  // that can surface as React #441 if the RSC redirect is mishandled).
  const { data: membership } = await supabase
    .from("company_members")
    .select("company_id")
    .eq("user_id", data.user.id)
    .eq("status", "active")
    .limit(1)
    .maybeSingle();

  redirect(membership ? "/admin" : "/onboarding");
}

export async function registerAction(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  const parsed = parseForm(registerSchema, formData);
  if (!parsed.ok) return fail("Revisá los campos.", parsed.errors);

  const supabase = await supabaseRequired();
  if (!supabase) return fail("Servicio no configurado.");

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${getAppUrl()}/auth/callback?next=/onboarding`,
    },
  });

  if (error) {
    if (error.message.toLowerCase().includes("already registered")) {
      return fail("Ya existe una cuenta con ese email. Probá iniciar sesión.");
    }
    return fail("No se pudo crear la cuenta. Intentá nuevamente.");
  }

  // When email confirmation is disabled, session exists → go to onboarding.
  if (data.session) redirect("/onboarding");

  redirect("/verify-email");
}

export async function logoutAction(): Promise<void> {
  const supabase = await supabaseRequired();
  if (supabase) await supabase.auth.signOut();
  redirect("/login");
}

export async function forgotPasswordAction(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  const parsed = parseForm(forgotPasswordSchema, formData);
  if (!parsed.ok) return fail("Revisá los campos.", parsed.errors);

  const supabase = await supabaseRequired();
  if (!supabase) return fail("Servicio no configurado.");

  // Always OK — never reveal whether the email exists.
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${getAppUrl()}/auth/callback?next=/reset-password`,
  });

  return ok();
}

export async function resetPasswordAction(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  const parsed = parseForm(resetPasswordSchema, formData);
  if (!parsed.ok) return fail("Revisá los campos.", parsed.errors);

  const supabase = await supabaseRequired();
  if (!supabase) return fail("Servicio no configurado.");

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    if (error.message.toLowerCase().includes("session")) {
      return fail("El enlace expiró. Solicitá uno nuevo.");
    }
    return fail("No se pudo actualizar la contraseña.");
  }

  redirect("/admin");
}

/** Exchange the OAuth/email code for a session, then redirect. */
export async function authCallback(code: string, next?: string): Promise<void> {
  const supabase = await supabaseRequired();
  if (!supabase) redirect("/setup");

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) redirect("/login?error=auth");

  const target =
    next && next.startsWith("/") && !next.startsWith("//") ? next : "/admin";
  redirect(target);
}

const unusedZod = z; // keep z import used if schemas change
void unusedZod;
