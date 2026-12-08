"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { loginAction } from "@/modules/auth/actions";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/page-header";
import { Suspense } from "react";

function LoginForm() {
  const search = useSearchParams();
  const next = search.get("next");
  const hasError = search.get("error") === "auth";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Iniciar sesión
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Accedé a tu cuenta para continuar.
        </p>
      </div>

      {hasError && (
        <Alert>No pudimos completar la autenticación. Intentá de nuevo.</Alert>
      )}

      <Form action={loginAction} className="space-y-4">
        {next && <input type="hidden" name="next" value={next} />}
        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="tu@empresa.com"
        />
        <Input
          label="Contraseña"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
        />
        <Button type="submit" className="w-full">
          Entrar
        </Button>
      </Form>

      <div className="flex items-center justify-between text-sm">
        <Link
          href="/forgot-password"
          className="text-zinc-600 hover:underline dark:text-zinc-300"
        >
          ¿Olvidaste tu contraseña?
        </Link>
        <Link
          href="/register"
          className="font-medium text-[var(--brand,#4f46e5)] hover:underline"
        >
          Crear cuenta
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
