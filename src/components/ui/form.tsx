"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { parseNextRedirect } from "@/lib/next-redirect";

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Accepts both signatures:
 *  - 2-arg useActionState style: (prev, formData) => Promise<ActionResult>
 *  - 1-arg plain style:           (formData) => Promise<ActionResult | void>
 * Uses `any` for prev/result so any ActionResult<T> is assignable (strict
 * function parameter variance would otherwise reject them).
 */
export type FormAction =
  | ((prev: any, formData: FormData) => Promise<any>)
  | ((formData: FormData) => Promise<any>);

/**
 * Server references from createServerReference always report `.length === 0`,
 * so arity-dispatch wrongly treated every action as 1-arg and called
 * `action(formData)` — 2-arg actions then received formData as `prev` and
 * `undefined` as formData (prod 500 / digest 3226533999 on login).
 * Always invoke the useActionState convention: (prev, formData).
 * One-arg Form actions must accept `(_prev, formData)` as well.
 */

/**
 * Client-side form wrapper around a server action.
 * Handles: pending state, action result (ok/error), field errors, toast.
 */
export function Form({
  action,
  onSuccess,
  onResult,
  successMessage,
  children,
  className,
  ...props
}: {
  action: FormAction;
  onSuccess?: () => void;
  /** Receives the ActionResult (or undefined on redirect/throw) so parents can show field errors. */
  onResult?: (result: unknown) => void;
  successMessage?: string;
  children: React.ReactNode;
  className?: string;
} & Omit<React.FormHTMLAttributes<HTMLFormElement>, "action">) {
  const [pending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<
    Record<string, string> | undefined
  >();
  const formRef = React.useRef<HTMLFormElement>(null);
  const router = useRouter();

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setError(null);
    setFieldErrors(undefined);
    startTransition(async () => {
      try {
        const result = await (action as (
          prev: unknown,
          formData: FormData
        ) => Promise<any>)(undefined, formData);
        onResult?.(result);
        if (result && result.ok === false) {
          setError(result.error ?? "Ocurrió un error.");
          setFieldErrors(result.fieldErrors);
          return;
        }
        formRef.current?.reset();
        onSuccess?.();
      } catch (err) {
        // Never swallow Next.js redirects — navigate explicitly.
        const redirect = parseNextRedirect(err);
        if (redirect) {
          if (redirect.type === "replace") router.replace(redirect.url);
          else router.push(redirect.url);
          return;
        }
        // NEXT_HTTP_ACCESS_FALLBACK / abort noise → friendly copy
        const digest =
          typeof err === "object" && err && "digest" in err
            ? String((err as { digest?: unknown }).digest ?? "")
            : "";
        if (digest.startsWith("NEXT_HTTP")) {
          setError("No se encontró la página solicitada.");
          return;
        }
        setError(
          err instanceof Error && err.message && err.message !== "NEXT_REDIRECT"
            ? err.message
            : "Ocurrió un error inesperado. Intentá nuevamente."
        );
      }
    });
  };

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      className={cn("space-y-4", className)}
      noValidate
      {...props}
    >
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
        >
          {error}
        </div>
      )}
      <FieldErrors errors={fieldErrors} />
      <fieldset disabled={pending} className="contents">
        {children}
      </fieldset>
      {successMessage && !error && pending && (
        <span className="sr-only" aria-live="polite">
          {successMessage}
        </span>
      )}
    </form>
  );
}

function FieldErrors({ errors }: { errors?: Record<string, string> }) {
  if (!errors || Object.keys(errors).length === 0) return null;
  return (
    <ul className="sr-only" aria-live="polite">
      {Object.entries(errors).map(([k, v]) => (
        <li key={k}>{v}</li>
      ))}
    </ul>
  );
}
