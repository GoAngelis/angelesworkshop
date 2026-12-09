import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  if (!rateLimit(request, "newsletter", 5, 10 * 60_000)) {
    return NextResponse.json({ error: "tooMany" }, { status: 429 });
  }
  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().slice(0, 120) : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "emailFormat" }, { status: 400 });
  if (!process.env.BREVO_API_KEY) return NextResponse.json({ error: "notConfigured" }, { status: 500 });

  const res = await fetch("https://api.brevo.com/v3/contacts", {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json", "api-key": process.env.BREVO_API_KEY },
    body: JSON.stringify({ email, updateEnabled: true }),
  });
  if (!res.ok) {
    console.error("Brevo error:", await res.text().catch(() => ""));
    return NextResponse.json({ error: "failed" }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
