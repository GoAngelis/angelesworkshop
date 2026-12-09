import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSession();
  return NextResponse.json(
    { user: user ? { username: user.username, companyName: user.companyName, fullName: user.fullName } : null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
