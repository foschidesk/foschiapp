/**
 * Environment accessors with lazy validation.
 * Never throws at import time so `next build` works without env set;
 * callers get `null` and render a "configure environment" state.
 */

export interface SupabasePublicEnv {
  url: string;
  anonKey: string;
}

export function getPublicSupabaseEnv(): SupabasePublicEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

export function getServiceRoleKey(): string | null {
  // Server-only. Never expose via NEXT_PUBLIC_.
  return process.env.SUPABASE_SERVICE_ROLE_KEY ?? null;
}

export function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

export function getAppName(): string {
  return process.env.NEXT_PUBLIC_APP_NAME ?? "FoschiDesk";
}

export function getCronSecret(): string | null {
  return process.env.CRON_SECRET ?? null;
}

export function isSupabaseConfigured(): boolean {
  return getPublicSupabaseEnv() !== null;
}
