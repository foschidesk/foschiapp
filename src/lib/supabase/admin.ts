import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getServiceRoleKey, getPublicSupabaseEnv } from "@/lib/env";

/**
 * Privileged client using the service-role key.
 * ONLY for server-side routines that must bypass RLS after an explicit
 * authorization check performed with the user-scoped client (cron worker,
 * super-admin aggregation). Never import from client components.
 */
export function createAdminClient() {
  const env = getPublicSupabaseEnv();
  const serviceKey = getServiceRoleKey();
  if (!env || !serviceKey) return null;

  return createClient(env.url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
