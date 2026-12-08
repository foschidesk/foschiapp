"use client";

import { resetPasswordAction } from "@/modules/auth/actions";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/page-header";

export default function ResetPasswordPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Nueva contraseña
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Elegí una contraseña nueva para tu cuenta.
        </p>
      </div>

      <Alert tone="info">
        Si abriste este enlace desde otro dispositivo, asegurate de haber
        iniciado sesión primero.
      </Alert>

      <Form action={resetPasswordAction} className="space-y-4">
        <Input
          label="Nueva contraseña"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          placeholder="••••••••"
        />
        <Input
          label="Repetir contraseña"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          placeholder="••••••••"
        />
        <Button type="submit" className="w-full">
          Guardar contraseña
        </Button>
      </Form>
    </div>
  );
}
