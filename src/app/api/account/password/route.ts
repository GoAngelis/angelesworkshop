import { NextResponse } from "next/server";
import { assertWriteToken, sanity } from "@/sanity/lib/client";
import { createSessionToken, getSession, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";
import { checkPassword, hashPassword, MIN_PASSWORD } from "@/lib/password";
import { rateLimit } from "@/lib/rate-limit";

// Αλλαγή κωδικού από τη σελίδα «Ο λογαριασμός μου»
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!rateLimit(request, "changePassword", 10, 15 * 60_000)) {
    return NextResponse.json({ error: "tooMany" }, { status: 429 });
  }
  assertWriteToken();

  const body = await request.json().catch(() => null);
  const current = typeof body?.current === "string" ? body.current : "";
  const next = typeof body?.next === "string" ? body.next : "";
  if (next.length < MIN_PASSWORD) return NextResponse.json({ error: "passwordShort" }, { status: 400 });

  const user = await sanity.fetch<{ _rev: string; password?: string; sessionVersion?: number } | null>(
    `*[_id == $id][0]{_rev, password, sessionVersion}`,
    { id: session._id },
  );
  if (!user || !(await checkPassword(current, user.password))) {
    return NextResponse.json({ error: "wrongPassword" }, { status: 400 });
  }

  // Νέα «έκδοση σύνδεσης»: οι άλλες συσκευές αποσυνδέονται, εδώ δίνουμε νέο cookie
  const version = (user.sessionVersion ?? 0) + 1;
  await sanity
    .patch(session._id)
    .ifRevisionId(user._rev)
    .set({ password: await hashPassword(next), passwordChangedAt: new Date().toISOString(), sessionVersion: version })
    .commit();

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, createSessionToken(session._id, version), sessionCookieOptions);
  return res;
}
