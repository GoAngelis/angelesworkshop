import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { sanity } from "@/sanity/lib/client";
import { legacyCountryToCode } from "./countries";

export const SESSION_COOKIE = "b2b_session";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 ημέρες

function secret(): string {
  const s = process.env.JWT_SECRET;
  // Χωρίς σταθερό μυστικό ο καθένας θα μπορούσε να φτιάξει ψεύτικο cookie σύνδεσης
  if (!s || s.length < 16) {
    throw new Error("Το JWT_SECRET λείπει από το .env.local ή είναι μικρότερο από 16 χαρακτήρες");
  }
  return s;
}

export interface SessionUser {
  _id: string;
  username: string;
  fullName: string | null;
  companyName: string | null;
  email: string | null;
  phone: string | null;
  afm: string | null;
  countryCode: string | null;
}

/** @param version ο μετρητής sessionVersion του πελάτη (αυξάνεται σε κάθε αλλαγή κωδικού) */
export function createSessionToken(userId: string, version = 0): string {
  return jwt.sign({ sub: userId, v: version }, secret(), { expiresIn: MAX_AGE });
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: MAX_AGE,
};

/**
 * Ο συνδεδεμένος ΚΑΙ εγκεκριμένος πελάτης, ή null.
 * Κάθε φορά ελέγχει ξανά στο Sanity ότι ο λογαριασμός είναι εγκεκριμένος,
 * ώστε όταν αφαιρείτε την έγκριση να ισχύει αμέσως.
 */
export const getSession = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  let key: string;
  try {
    key = secret();
  } catch (err) {
    // Το site συνεχίζει να λειτουργεί για επισκέπτες· το μήνυμα φαίνεται στα logs του Vercel
    console.error((err as Error).message);
    return null;
  }

  let userId: string;
  let version = 0;
  try {
    const payload = jwt.verify(token, key) as jwt.JwtPayload;
    // Συμβατότητα με τα cookies του παλιού site ({ userId })
    userId = (payload.sub as string) || (payload.userId as string);
    version = Number(payload.v ?? 0);
    if (!userId) return null;
  } catch {
    return null;
  }

  const user = await sanity.fetch<
    (SessionUser & { isApproved?: boolean; country?: string; sessionVersion?: number }) | null
  >(
    `*[_type == "user" && _id == $id][0]{_id, username, fullName, companyName, email, phone, afm, countryCode, country, isApproved, sessionVersion}`,
    { id: userId },
  );
  if (!user || user.isApproved !== true) return null;
  // Μετά από αλλαγή/επαναφορά κωδικού ο μετρητής αυξάνεται και οι παλιές συνδέσεις δεν ισχύουν
  if (version !== (user.sessionVersion ?? 0)) return null;

  return {
    _id: user._id,
    username: user.username,
    fullName: user.fullName ?? null,
    companyName: user.companyName ?? null,
    email: user.email ?? null,
    phone: user.phone ?? null,
    afm: user.afm ?? null,
    countryCode: user.countryCode || legacyCountryToCode(user.country),
  };
});
