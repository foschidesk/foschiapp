"use client";

import Link from "next/link";
import { registerAction } from "@/modules/auth/actions";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function RegisterPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Crear cuenta
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Registrate para crear tu empresa o unirte a un equipo.
        </p>
      </div>

      <Form action={registerAction} className="space-y-4">
        <Input
          label="Nombre completo"
          name="fullName"
          autoComplete="name"
          required
          placeholder="Ana Gómez"
        />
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
          autoComplete="new-password"
          required
          minLength={8}
          hint="Mínimo 8 caracteres"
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
          Crear cuenta
        </Button>
      </Form>

      <p className="text-center text-sm text-zinc-600 dark:text-zinc-300">
        ¿Ya tenés cuenta?{" "}
        <Link
          href="/login"
          className="font-medium text-[var(--brand,#4f46e5)] hover:underline"
        >
          Iniciá sesión
        </Link>
      </p>
    </div>
  );
}
