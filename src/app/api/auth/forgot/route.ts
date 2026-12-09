import { NextResponse } from "next/server";
import { assertWriteToken, sanity } from "@/sanity/lib/client";
import { newResetToken } from "@/lib/password";
import { button, canEmailCustomers, emailCustomer, emailLayout, esc, notifyShop, siteUrl } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";

// «Ξεχάσατε τον κωδικό;»: στέλνει link επαναφοράς.
// Απαντά πάντα το ίδιο, ώστε να μη φαίνεται ποια email είναι πελάτες.
export async function POST(request: Request) {
  if (!rateLimit(request, "forgot", 5, 15 * 60_000)) {
    return NextResponse.json({ error: "tooMany" }, { status: 429 });
  }
  assertWriteToken();
  const body = await request.json().catch(() => null);
  const login = typeof body?.email === "string" ? body.email.trim().toLowerCase().slice(0, 120) : "";
  const locale = body?.locale === "en" ? "en" : "el";
  if (!login) return NextResponse.json({ error: "required" }, { status: 400 });

  const user = await sanity.fetch<{ _id: string; email?: string; fullName?: string; companyName?: string; username: string } | null>(
    `*[_type == "user" && (lower(email) == $login || lower(username) == $login)][0]{_id, email, fullName, companyName, username}`,
    { login },
  );

  if (user?.email) {
    const { token, hash, expires } = newResetToken();
    await sanity.patch(user._id).set({ resetTokenHash: hash, resetTokenExpires: expires }).commit();
    const link = `${siteUrl()}${locale === "en" ? "/en" : ""}/reset-password?token=${token}`;
    const en = locale === "en";

    if (canEmailCustomers()) {
      await emailCustomer(
        user.email,
        en ? "Reset your password – Angeles Workshop" : "Επαναφορά κωδικού – Angeles Workshop",
        emailLayout(
          en ? "Reset your password" : "Επαναφορά κωδικού",
          `<p>${en ? "Hello" : "Γεια σας"} ${esc(user.fullName || user.username)},</p>
           <p>${
             en
               ? "We received a request to reset the password of your B2B account. The link is valid for 1 hour."
               : "Λάβαμε αίτημα επαναφοράς του κωδικού για τον B2B λογαριασμό σας. Το link ισχύει για 1 ώρα."
           }</p>${button(link, en ? "SET A NEW PASSWORD" : "ΟΡΙΣΜΟΣ ΝΕΟΥ ΚΩΔΙΚΟΥ")}
           <p style="color:#888;font-size:13px;margin-top:24px">${
             en
               ? "If you did not request this, you can ignore this email; your password will not change."
               : "Αν δεν το ζητήσατε εσείς, αγνοήστε αυτό το email· ο κωδικός σας δεν αλλάζει."
           }</p>`,
        ),
      );
    } else {
      // Χωρίς επιβεβαιωμένο domain στο Resend, το email πάει στο εργαστήριο για προώθηση
      await notifyShop(
        `🔑 Αίτημα επαναφοράς κωδικού – ${user.companyName || user.username}`,
        emailLayout(
          "Αίτημα επαναφοράς κωδικού",
          `<p>Ο πελάτης <strong>${esc(user.companyName || user.fullName || user.username)}</strong> (${esc(user.email)}) ζήτησε επαναφορά κωδικού.</p>
           <p>Προωθήστε του το παρακάτω link (ισχύει για 1 ώρα):</p>
           <p style="word-break:break-all;background:#f5f1e8;padding:10px;border-radius:4px">${esc(link)}</p>
           <p style="color:#888;font-size:13px">Για να το λαμβάνει ο πελάτης απευθείας, ρυθμίστε επιβεβαιωμένο domain στο Resend και τη μεταβλητή RESEND_FROM.</p>`,
        ),
      );
    }
  }

  return NextResponse.json({ ok: true });
}
