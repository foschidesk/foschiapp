import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getPublicSupabaseEnv, getAppUrl } from "@/lib/env";

/**
 * OAuth / magic-link / email-redirect callback.
 * Exchanges the code for a session and redirects to the requested page.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/admin";
  const env = getPublicSupabaseEnv();

  if (!env) {
    return NextResponse.redirect(`${origin}/setup`);
  }

  if (code) {
    const supabase = createServerClient(env.url, env.anonKey, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
        },
      },
    });

    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const safeNext =
        next.startsWith("/") && !next.startsWith("//") ? next : "/admin";
      const response = NextResponse.redirect(`${origin}${safeNext}`);
      // Persist refreshed cookies on the response
      return response;
    }
  }

  return NextResponse.redirect(`${getAppUrl()}/login?error=auth`);
}
