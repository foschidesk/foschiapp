"use client";

import * as React from "react";
import Link from "next/link";
import { forgotPasswordAction } from "@/modules/auth/actions";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function ForgotPasswordPage() {
  const [sent, setSent] = React.useState(false);

  if (sent) {
    return (
      <div className="space-y-4 text-center">
        <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Revisá tu email
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Si existe una cuenta con ese email, vas a recibir un enlace para
          restablecer tu contraseña.
        </p>
        <Link
          href="/login"
          className="inline-block text-sm font-medium text-[var(--brand,#4f46e5)] hover:underline"
        >
          Volver a iniciar sesión
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Recuperar contraseña
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Te enviaremos un enlace de recuperación.
        </p>
      </div>

      <Form action={forgotPasswordAction} onSuccess={() => setSent(true)} className="space-y-4">
        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="tu@empresa.com"
        />
        <Button type="submit" className="w-full">
          Enviar enlace
        </Button>
      </Form>

      <p className="text-center text-sm">
        <Link
          href="/login"
          className="text-zinc-600 hover:underline dark:text-zinc-300"
        >
          Volver a iniciar sesión
        </Link>
      </p>
    </div>
  );
}
