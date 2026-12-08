"use client";

import { useRouter } from "next/navigation";
import { Form, type FormAction } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { CustomerFormFields } from "./customer-form-fields";

type Action = FormAction;

/** Shared create/edit form for customers (client-side). */
export function CustomerForm({
  action,
  submitLabel,
  defaultValues = {},
  id,
  redirectTo = "/admin/customers",
}: {
  action: Action;
  submitLabel: string;
  defaultValues?: Record<string, string>;
  id?: string;
  redirectTo?: string;
}) {
  const router = useRouter();
  return (
    <Form
      action={action}
      onSuccess={() => router.push(redirectTo)}
      className="space-y-4"
    >
      {id && <input type="hidden" name="id" value={id} />}
      <CustomerFormFields defaultValues={defaultValues} />
      <div className="flex gap-3 pt-2">
        <Button type="submit">{submitLabel}</Button>
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          Cancelar
        </Button>
      </div>
    </Form>
  );
}
