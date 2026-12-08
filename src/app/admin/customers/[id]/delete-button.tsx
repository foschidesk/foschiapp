"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { deleteCustomerAction } from "@/modules/customers/actions";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Trash2 } from "lucide-react";

export function DeleteCustomerButton({ id }: { id: string }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [pending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);

  const confirm = () => {
    setError(null);
    startTransition(async () => {
      const fd = new FormData();
      fd.set("id", id);
      const res = await deleteCustomerAction(fd);
      if (res && res.ok === false) {
        setError(res.error ?? "No se pudo eliminar.");
        return;
      }
      setOpen(false);
      router.push("/admin/customers");
      router.refresh();
    });
  };

  return (
    <>
      <Button variant="danger" size="sm" onClick={() => setOpen(true)}>
        <Trash2 aria-hidden className="h-3.5 w-3.5" /> Eliminar
      </Button>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title="Eliminar cliente"
        description="Se realizará una baja lógica: el cliente dejará de aparecer en listados pero se conservará el historial de pedidos y reservas."
      >
        {error && (
          <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button variant="danger" loading={pending} onClick={confirm}>
            Eliminar
          </Button>
        </div>
      </Modal>
    </>
  );
}
