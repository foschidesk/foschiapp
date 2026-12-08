import { requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader, Breadcrumbs, Alert } from "@/components/ui/page-header";
import { BookingCreateForm } from "../booking-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Nueva reserva" };

export default async function NewBookingPage() {
  const { company } = await requirePermission("bookings", "create");
  const supabase = await createClient();
  if (!supabase) return <Alert>Supabase no está configurado.</Alert>;

  const [customersRes, servicesRes, membersRes] = await Promise.all([
    supabase
      .from("customers")
      .select("id, first_name, last_name")
      .eq("company_id", company.id)
      .is("deleted_at", null)
      .order("first_name"),
    supabase
      .from("services")
      .select("id, name, duration_min")
      .eq("company_id", company.id)
      .is("deleted_at", null)
      .eq("is_active", true)
      .order("name"),
    supabase
      .from("company_members")
      .select("id, profiles:user_id ( full_name, email )")
      .eq("company_id", company.id)
      .eq("status", "active"),
  ]);

  const customers = (customersRes.data ?? []).map((c) => ({
    id: c.id,
    label: `${c.first_name} ${c.last_name}`.trim(),
  }));

  const services = (servicesRes.data ?? []).map((s) => ({
    id: s.id,
    label: s.name,
    meta: String(s.duration_min),
  }));

  const staff = (membersRes.data ?? []).map((m) => {
    const p = m.profiles as unknown as { full_name: string | null; email: string | null } | null;
    return {
      id: m.id,
      label: p?.full_name || p?.email || "Miembro",
    };
  });

  return (
    <div className="max-w-2xl">
      <Breadcrumbs
        items={[{ label: "Reservas", href: "/admin/bookings" }, { label: "Nueva reserva" }]}
      />
      <PageHeader
        title="Nueva reserva"
        description="Las superposiciones se bloquean a nivel de base de datos."
      />
      <Card>
        <CardHeader>
          <CardTitle>Datos de la reserva</CardTitle>
        </CardHeader>
        <CardContent>
          <BookingCreateForm customers={customers} services={services} staff={staff} />
        </CardContent>
      </Card>
    </div>
  );
}
