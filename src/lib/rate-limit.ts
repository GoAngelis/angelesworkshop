// Απλός περιορισμός αιτημάτων ανά IP, στη μνήμη του server.
// Δεν είναι τέλειος σε serverless (κάθε instance έχει δική του μνήμη),
// αλλά κόβει τις μαζικές δοκιμές κωδικών και τα spam στις φόρμες.
const buckets = new Map<string, number[]>();

export function rateLimit(request: Request, name: string, max: number, windowMs: number): boolean {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || "local";
  const key = `${name}:${ip}`;
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= max) {
    buckets.set(key, hits);
    return false;
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 5000) buckets.clear();
  return true;
}
