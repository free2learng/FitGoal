import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { safeRedirectPath } from "@/lib/safe-url";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = safeRedirectPath(requestUrl.searchParams.get("next"));

  const oauthError = requestUrl.searchParams.get("error_description") ?? requestUrl.searchParams.get("error");
  if (oauthError) return loginError(requestUrl.origin, oauthError);
  if (!code) return loginError(requestUrl.origin, "missing-auth-code");

  const supabase = await createSupabaseServerClient();
  if (!supabase) return loginError(requestUrl.origin, "supabase-not-configured");

  // Previously a failed exchange was ignored, so users silently landed back as "Guest".
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    console.error("[auth/callback] exchangeCodeForSession failed:", error.message);
    return loginError(requestUrl.origin, error.message);
  }

  return NextResponse.redirect(new URL(next, requestUrl.origin));
}

function loginError(origin: string, message: string) {
  const url = new URL("/login", origin);
  url.searchParams.set("error", message);
  return NextResponse.redirect(url);
}
