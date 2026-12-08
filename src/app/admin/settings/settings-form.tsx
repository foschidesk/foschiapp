"use client";

import { Form, type FormAction } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

type Action = FormAction;

const CURRENCIES = ["ARS", "USD", "EUR", "MXN", "CLP", "COP", "UYP", "BRL"].map((c) => ({
  value: c,
  label: c,
}));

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
].map((tz) => ({ value: tz, label: tz }));

export function SettingsForm({
  action,
  defaultValues,
  disabled,
}: {
  action: Action;
  defaultValues: Record<string, string>;
  disabled: boolean;
}) {
  return (
    <Form action={action} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Nombre comercial *"
          name="name"
          required
          disabled={disabled}
          defaultValue={defaultValues.name}
        />
        <Input
          label="Razón social"
          name="legal_name"
          disabled={disabled}
          defaultValue={defaultValues.legal_name}
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Email de contacto"
          name="email"
          type="email"
          disabled={disabled}
          defaultValue={defaultValues.email}
        />
        <Input
          label="Teléfono"
          name="phone"
          disabled={disabled}
          defaultValue={defaultValues.phone}
        />
      </div>
      <Input
        label="Sitio web"
        name="website"
        type="url"
        disabled={disabled}
        defaultValue={defaultValues.website}
        placeholder="https://…"
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Select
          label="Moneda"
          name="currency"
          disabled={disabled}
          defaultValue={defaultValues.currency}
          options={CURRENCIES}
        />
        <Select
          label="Zona horaria"
          name="timezone"
          disabled={disabled}
          defaultValue={defaultValues.timezone}
          options={TIMEZONES}
        />
        <Select
          label="Idioma"
          name="locale"
          disabled={disabled}
          defaultValue={defaultValues.locale}
          options={[
            { value: "es-AR", label: "Español (AR)" },
            { value: "es-MX", label: "Español (MX)" },
            { value: "es-CL", label: "Español (CL)" },
            { value: "es-CO", label: "Español (CO)" },
            { value: "es-UY", label: "Español (UY)" },
            { value: "pt-BR", label: "Portugués (BR)" },
            { value: "en-US", label: "English (US)" },
          ]}
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Color de marca"
          name="primary_color"
          type="color"
          disabled={disabled}
          defaultValue={defaultValues.primary_color}
          hint="Se aplica al panel administrativo"
        />
        <Input
          label="Cancelación gratuita hasta (horas antes)"
          name="booking_cancel_hours"
          type="number"
          min="0"
          max="720"
          disabled={disabled}
          defaultValue={defaultValues.booking_cancel_hours}
        />
      </div>
      {!disabled && (
        <Button type="submit">Guardar cambios</Button>
      )}
    </Form>
  );
}
