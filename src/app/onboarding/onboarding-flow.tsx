"use client";

import * as React from "react";
import { createCompanyAction } from "@/modules/company/actions";
import { slugify } from "@/lib/utils";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/actions";

interface Template {
  key: string;
  name: string;
  description: string | null;
  icon: string | null;
}

const CURRENCIES = [
  { value: "ARS", label: "Peso argentino (ARS)" },
  { value: "USD", label: "Dólar (USD)" },
  { value: "EUR", label: "Euro (EUR)" },
  { value: "MXN", label: "Peso mexicano (MXN)" },
  { value: "CLP", label: "Peso chileno (CLP)" },
  { value: "COP", label: "Peso colombiano (COP)" },
  { value: "UYP", label: "Peso uruguayo (UYP)" },
  { value: "BRL", label: "Real (BRL)" },
];

const TIMEZONES = [
  "America/Argentina/Buenos_Aires",
  "America/Mexico_City",
  "America/Santiago",
  "America/Bogota",
  "America/Montevideo",
  "America/Sao_Paulo",
  "America/Lima",
  "America/New_York",
  "Europe/Madrid",
  "UTC",
];

export function OnboardingFlow({
  templates,
  userEmail,
}: {
  templates: Template[];
  userEmail: string;
}) {
  // Form invokes server actions as (prev, formData). Do NOT wrap with
  // useActionState here — that formAction only accepts FormData as arg0,
  // so Form's (undefined, formData) call delivered undefined to the server.
  const [fieldErrors, setFieldErrors] = React.useState<
    Record<string, string> | undefined
  >();
  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [slugTouched, setSlugTouched] = React.useState(false);
  const [template, setTemplate] = React.useState(templates[0]?.key ?? "custom");

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-6">
        <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Creá tu empresa
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Conectado como <strong>{userEmail}</strong>. Elegí una plantilla de
          negocio para empezar con los módulos recomendados.
        </p>
      </div>

      <Form
        action={createCompanyAction}
        onResult={(result) => {
          const r = result as ActionResult | undefined;
          setFieldErrors(
            r && r.ok === false ? r.fieldErrors : undefined
          );
        }}
        className="space-y-5"
      >
        <div>
          <p className="mb-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Plantilla de negocio
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {templates.map((t) => (
              <label
                key={t.key}
                className={`cursor-pointer rounded-lg border p-3 text-sm transition-colors ${
                  template === t.key
                    ? "border-[var(--brand,#4f46e5)] bg-indigo-50/60 dark:bg-indigo-950/40"
                    : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-700 dark:hover:border-zinc-600"
                }`}
              >
                <input
                  type="radio"
                  name="template"
                  value={t.key}
                  checked={template === t.key}
                  onChange={() => setTemplate(t.key)}
                  className="sr-only"
                />
                <span className="font-medium text-zinc-900 dark:text-zinc-100">
                  {t.name}
                </span>
                {t.description && (
                  <span className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400">
                    {t.description}
                  </span>
                )}
              </label>
            ))}
            {templates.length === 0 && (
              <p className="text-sm text-zinc-500">
                Usaremos la plantilla «Negocio personalizado».
              </p>
            )}
          </div>
          {templates.length === 0 && (
            <input type="hidden" name="template" value="custom" />
          )}
        </div>

        <Input
          label="Nombre de la empresa"
          name="name"
          required
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (!slugTouched) setSlug(slugify(e.target.value));
          }}
          placeholder="Mi Negocio SRL"
          error={fieldErrors?.name}
        />

        <Input
          label="Slug (identificador en la URL)"
          name="slug"
          required
          value={slug}
          onChange={(e) => {
            setSlugTouched(true);
            setSlug(slugify(e.target.value));
          }}
          placeholder="mi-negocio"
          hint="Solo minúsculas, números y guiones. Ej: mi-negocio"
          error={fieldErrors?.slug}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Moneda"
            name="currency"
            defaultValue="ARS"
            options={CURRENCIES}
            error={fieldErrors?.currency}
          />
          <Select
            label="Zona horaria"
            name="timezone"
            defaultValue="America/Argentina/Buenos_Aires"
            options={TIMEZONES.map((tz) => ({ value: tz, label: tz }))}
            error={fieldErrors?.timezone}
          />
        </div>

        <Button type="submit" className="w-full">
          Crear empresa y continuar
        </Button>
      </Form>
    </div>
  );
}
