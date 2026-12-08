"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { updateProfileAction } from "@/modules/profile/actions";

export function ProfileForm({
  defaultValues,
}: {
  defaultValues: { full_name: string; email: string; phone: string };
}) {
  const router = useRouter();
  return (
    <Form
      action={updateProfileAction}
      onSuccess={() => router.refresh()}
      successMessage="Perfil actualizado"
      className="space-y-4"
    >
      <Input
        label="Nombre completo"
        name="full_name"
        required
        defaultValue={defaultValues.full_name}
      />
      <Input
        label="Email"
        name="email"
        type="email"
        defaultValue={defaultValues.email}
        readOnly
        disabled
        hint="El email de acceso no se puede cambiar desde acá."
      />
      <Input
        label="Teléfono"
        name="phone"
        defaultValue={defaultValues.phone}
        placeholder="+54 11 5555-0000"
      />
      <Button type="submit">Guardar cambios</Button>
    </Form>
  );
}
