import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function RolesLegend({
  roles,
}: {
  roles: Array<{ name: string; description: string | null }>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Roles disponibles</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {roles.map((r) => (
            <div key={r.name} className="rounded-lg border border-zinc-100 p-3 dark:border-zinc-800">
              <dt className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                {r.name}
              </dt>
              {r.description && (
                <dd className="mt-0.5 text-xs text-zinc-500">{r.description}</dd>
              )}
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
