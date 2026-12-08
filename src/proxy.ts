import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getPublicSupabaseEnv } from "@/lib/env";

/**
 * Next.js 16 proxy (formerly middleware).
 * Refreshes the Supabase session cookie on every request and performs
 * coarse route protection. Fine-grained permission checks happen
 * server-side in layouts/actions via requirePermission().
 */

const AUTH_ROUTES = ["/login", "/register", "/forgot-password", "/reset-password"];
const PROTECTED_PREFIXES = ["/admin", "/portal", "/onboarding", "/super", "/invite"];
const SUPER_ADMIN_PREFIX = "/super";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const env = getPublicSupabaseEnv();

  // Environment not configured: allow public pages, block app areas with a hint.
  if (!env) {
    if (PROTECTED_PREFIXES.some((p) => pathname.startsWith(p))) {
      const url = request.nextUrl.clone();
      url.pathname = "/setup";
      url.search = "";
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  // Server-action POSTs must reach the action handler — never redirect them
  // (a 307 on Next-Action POST breaks the client and surfaces as 500).
  const isServerAction =
    request.headers.has("next-action") ||
    request.headers.has("next-action-state");

  // Refresh session (validates JWT against Supabase).
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isAuthRoute = AUTH_ROUTES.some((r) => pathname.startsWith(r));
  const isProtected = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));

  // Already logged in → away from auth pages (except reset-password which
  // requires a recovery session, so we allow it).
  if (!isServerAction && user && pathname === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/admin";
    url.search = "";
    return NextResponse.redirect(url);
  }
  if (!isServerAction && user && pathname === "/register") {
    const url = request.nextUrl.clone();
    url.pathname = "/onboarding";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (!isServerAction && !user && isProtected) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }

  // Super admin area: verify platform flag server-side here as first gate.
  if (user && pathname.startsWith(SUPER_ADMIN_PREFIX)) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("is_platform_admin")
      .eq("id", user.id)
      .maybeSingle();

    if (!profile?.is_platform_admin) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  // Silence unused var warning for isAuthRoute (kept for readability/extension).
  void isAuthRoute;

  return response;
}

export const config = {
  matcher: [
    /*
     * Run on everything except static assets:
     * - _next/static, _next/image, favicon
     * - common image/font extensions
     */
    "/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
