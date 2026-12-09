import { NextResponse } from "next/server";
import { checkPassword } from "@/lib/password";
import { sanity } from "@/sanity/lib/client";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  if (!rateLimit(request, "login", 10, 10 * 60_000)) {
    return NextResponse.json({ error: "tooMany" }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const login = typeof body?.username === "string" ? body.username.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!login || !password) return NextResponse.json({ error: "required" }, { status: 400 });

  // Σύνδεση με username ή email
  const user = await sanity.fetch<{ _id: string; password?: string; isApproved?: boolean; sessionVersion?: number } | null>(
    `*[_type == "user" && (lower(username) == lower($login) || lower(email) == lower($login))][0]{_id, password, isApproved, sessionVersion}`,
    { login },
  );

  const ok = await checkPassword(password, user?.password);
  if (!user || !ok) return NextResponse.json({ error: "wrongCredentials" }, { status: 401 });
  if (user.isApproved !== true) return NextResponse.json({ error: "pendingApproval" }, { status: 403 });

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, createSessionToken(user._id, user.sessionVersion ?? 0), sessionCookieOptions);
  return res;
}
