import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { acceptInvitationAction } from "@/modules/company/actions";
import { Form } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const metadata = { title: "Invitación" };

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const user = await getSessionUser();

  if (!user) {
    // Store intended token in a cookie-less way: pass through query after login.
    redirect(`/login?next=${encodeURIComponent(`/invite/${token}`)}`);
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-zinc-50 px-4 py-10 dark:bg-zinc-950">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Aceptar invitación
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Estás ingresando como <strong>{user.email}</strong>. Confirmá para
          unirte a la organización.
        </p>
        <Form action={acceptInvitationAction} className="mt-5">
          <input type="hidden" name="token" value={token} />
          <Input
            label="Token"
            name="token_display"
            value={token.slice(0, 12) + "…"}
            readOnly
            disabled
            className="mb-4 font-mono text-xs"
          />
          <Button type="submit" className="w-full">
            Unirme a la organización
          </Button>
        </Form>
      </div>
    </div>
  );
}
