"use client";

import * as React from "react";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { updateSiteSettingsAction } from "@/modules/super/actions";

export function SiteSettingsForm({ defaults }: { defaults: Record<string, string> }) {
  return (
    <Form action={updateSiteSettingsAction} className="space-y-4">
      <Input
        label="Título hero"
        name="hero_title"
        defaultValue={defaults.hero_title ?? "El sistema operativo para tu negocio"}
      />
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Texto hero
        </span>
        <textarea
          name="hero_subtitle"
          rows={3}
          defaultValue={defaults.hero_subtitle ?? ""}
          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        />
      </label>
      <Input
        label="Email de contacto"
        name="contact_email"
        type="email"
        defaultValue={defaults.contact_email ?? ""}
      />
      <Button type="submit">Guardar</Button>
    </Form>
  );
}
