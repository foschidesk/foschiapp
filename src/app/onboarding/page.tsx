import { redirect } from "next/navigation";
import { getSessionUser, getActiveCompany } from "@/lib/auth/session";
import { OnboardingFlow } from "./onboarding-flow";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Configuración inicial" };

export default async function OnboardingPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const company = await getActiveCompany();
  if (company) redirect("/admin");

  // List available templates for the selector.
  const supabase = await createClient();
  const templates = supabase
    ? (
        await supabase
          .from("business_templates")
          .select("key, name, description, icon")
          .order("sort_order")
      ).data ?? []
    : [];

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-zinc-50 px-4 py-10 dark:bg-zinc-950">
      <div className="w-full max-w-lg">
        <OnboardingFlow templates={templates} userEmail={user.email} />
      </div>
    </div>
  );
}
