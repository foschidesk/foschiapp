"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Form, type FormAction } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/utils";

type Action = FormAction;

export function PaymentForm({
  action,
  orderId,
  balance,
}: {
  action: Action;
  orderId: string;
  balance: number;
}) {
  const router = useRouter();
  return (
    <div>
      <p className="mb-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
        Registrar pago · saldo {formatMoney(balance)}
      </p>
      <Form action={action} onSuccess={() => router.refresh()} className="space-y-3">
        <input type="hidden" name="order_id" value={orderId} />
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Importe *"
            name="amount"
            type="number"
            step="0.01"
            min="0.01"
            required
            defaultValue={balance > 0 ? balance.toFixed(2) : ""}
            placeholder="0.00"
          />
          <Select
            label="Método"
            name="method"
            defaultValue="cash"
            options={[
              { value: "cash", label: "Efectivo" },
              { value: "card", label: "Tarjeta" },
              { value: "transfer", label: "Transferencia" },
              { value: "mercado_pago", label: "Mercado Pago" },
              { value: "other", label: "Otro" },
            ]}
          />
        </div>
        <Input label="Referencia (opcional)" name="reference" placeholder="N° de operación" />
        <Button type="submit" size="sm">
          Registrar pago
        </Button>
      </Form>
    </div>
  );
}
