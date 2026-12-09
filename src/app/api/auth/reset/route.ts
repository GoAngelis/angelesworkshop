import { NextResponse } from "next/server";
import { assertWriteToken, sanity } from "@/sanity/lib/client";
import { hashPassword, hashToken, MIN_PASSWORD } from "@/lib/password";
import { rateLimit } from "@/lib/rate-limit";

// Ορισμός νέου κωδικού από το link του email
export async function POST(request: Request) {
  if (!rateLimit(request, "reset", 10, 15 * 60_000)) {
    return NextResponse.json({ error: "tooMany" }, { status: 429 });
  }
  assertWriteToken();
  const body = await request.json().catch(() => null);
  const token = typeof body?.token === "string" ? body.token.slice(0, 100) : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!token) return NextResponse.json({ error: "invalidLink" }, { status: 400 });
  if (password.length < MIN_PASSWORD) return NextResponse.json({ error: "passwordShort" }, { status: 400 });

  const user = await sanity.fetch<{ _id: string; _rev: string; resetTokenExpires?: string; sessionVersion?: number } | null>(
    `*[_type == "user" && resetTokenHash == $hash][0]{_id, _rev, resetTokenExpires, sessionVersion}`,
    { hash: hashToken(token) },
  );
  if (!user || !user.resetTokenExpires || Date.parse(user.resetTokenExpires) < Date.now()) {
    return NextResponse.json({ error: "invalidLink" }, { status: 400 });
  }

  // Μίας χρήσης: το token σβήνεται μαζί με την αλλαγή, και όλες οι συνδέσεις ακυρώνονται
  await sanity
    .patch(user._id)
    .ifRevisionId(user._rev)
    .set({
      password: await hashPassword(password),
      passwordChangedAt: new Date().toISOString(),
      sessionVersion: (user.sessionVersion ?? 0) + 1,
    })
    .unset(["resetTokenHash", "resetTokenExpires"])
    .commit();

  return NextResponse.json({ ok: true });
}
