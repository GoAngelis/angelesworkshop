import "server-only";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";

export const MIN_PASSWORD = 8;
export const RESET_TTL_MS = 60 * 60 * 1000; // 1 ώρα

export const hashPassword = (password: string) => bcrypt.hash(password, 12);
export const checkPassword = (password: string, hash: string | null | undefined) =>
  !!hash && bcrypt.compare(password, hash);

// Το token πάει στον πελάτη· στο Sanity αποθηκεύεται μόνο το hash του,
// ώστε όποιος δει τη βάση να μην μπορεί να το χρησιμοποιήσει.
export function newResetToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token), expires: new Date(Date.now() + RESET_TTL_MS).toISOString() };
}

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
