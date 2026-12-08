"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Form, type FormAction } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/page-header";
import { Copy, Check } from "lucide-react";

type Action = FormAction;

export function InviteForm({
  action,
  roles,
}: {
  action: Action;
  roles: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [result, setResult] = React.useState<{ token: string; email: string } | null>(
    null
  );
  const [copied, setCopied] = React.useState(false);

  const inviteUrl = result
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/invite/${result.token}`
    : "";

  // Wrap the server action to capture the one-time invite token.
  const wrappedAction = React.useCallback(
    async (prev: unknown, formData: FormData) => {
      const res = await (action as (p: unknown, f: FormData) => Promise<unknown>)(prev, formData);
      const r = res as { ok: boolean; data?: { token: string; email: string } } | undefined;
      if (r?.ok && r.data?.token) setResult(r.data);
      return res as never;
    },
    [action]
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="space-y-4">
      <Form
        action={wrappedAction as never}
        onSuccess={() => router.refresh()}
        className="space-y-3"
      >
        <Input label="Email del invitado" name="email" type="email" required placeholder="persona@empresa.com" />
        <Select
          label="Rol"
          name="role_id"
          required
          placeholder="Elegí un rol"
          options={roles.map((r) => ({ value: r.id, label: r.name }))}
        />
        <Button type="submit">Generar invitación</Button>
      </Form>

      {result && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-900 dark:bg-emerald-950">
          <p className="text-sm font-medium text-emerald-800 dark:text-emerald-200">
            Invitación creada para {result.email}
          </p>
          <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300">
            Compartí este enlace (se muestra una sola vez):
          </p>
          <div className="mt-2 flex items-center gap-2">
            <code className="flex-1 truncate rounded bg-white px-2 py-1.5 font-mono text-xs dark:bg-zinc-900">
              {inviteUrl}
            </code>
            <button
              type="button"
              onClick={copy}
              aria-label="Copiar enlace"
              className="rounded-lg bg-emerald-600 p-2 text-white hover:bg-emerald-500"
            >
              {copied ? (
                <Check aria-hidden className="h-4 w-4" />
              ) : (
                <Copy aria-hidden className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      )}

      <Alert tone="info">
        El servicio de email no está configurado en el MVP: compartí el enlace
        manualmente. El invitado debe registrarse con el mismo email.
      </Alert>
    </div>
  );
}
