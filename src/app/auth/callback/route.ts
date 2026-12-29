import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/shared/supabase/server";

/** Link in the sign-up confirmation email lands here; it opens the session, then continues. */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const token = url.searchParams.get("token_hash");
  const next = url.searchParams.get("next");
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
  if (token) {
    // Works on any device: people often sign up on a computer and open the email on their phone.
    const db = await createClient();
    const { error } = await db.auth.verifyOtp({ type: "email", token_hash: token });
    if (!error) return NextResponse.redirect(new URL(safeNext, url.origin));
  } else if (code) {
    const db = await createClient();
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(safeNext, url.origin));
  }
  return NextResponse.redirect(new URL("/login", url.origin));
}
