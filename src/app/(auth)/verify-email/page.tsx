import Link from "next/link";
import { MailCheck } from "lucide-react";

export const metadata = { title: "Verificá tu email" };

export default function VerifyEmailPage() {
  return (
    <div className="space-y-4 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
        <MailCheck aria-hidden className="h-6 w-6" />
      </div>
      <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
        Verificá tu email
      </h1>
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        Te enviamos un enlace de confirmación. Hacé click en él para activar tu
        cuenta y continuar con la creación de tu empresa.
      </p>
      <p className="text-xs text-zinc-400 dark:text-zinc-500">
        ¿No lo encontraste? Revisá la carpeta de spam.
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
