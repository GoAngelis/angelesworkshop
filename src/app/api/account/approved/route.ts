import { NextResponse } from "next/server";
import { assertWriteToken, sanity } from "@/sanity/lib/client";
import { button, canEmailCustomers, emailCustomer, emailLayout, esc, siteUrl } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";

interface ApprovedUser {
  _id: string;
  _rev: string;
  isApproved?: boolean;
  approvalEmailSentAt?: string;
  email?: string;
  fullName?: string;
  companyName?: string;
  username: string;
  locale?: string;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Καλείται από το Studio μετά το Publish ενός πελάτη που εγκρίθηκε.
// Στέλνει το email μία φορά μόνο, και μόνο σε πελάτη που είναι πράγματι εγκεκριμένος,
// οπότε δεν μπορεί να χρησιμοποιηθεί καταχρηστικά από έξω.
export async function POST(request: Request) {
  if (!rateLimit(request, "approved", 30, 10 * 60_000)) {
    return NextResponse.json({ error: "tooMany" }, { status: 429 });
  }
  assertWriteToken();
  const body = await request.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id.replace(/^drafts\./, "") : "";
  if (!/^[\w.-]+$/.test(id)) return NextResponse.json({ error: "id" }, { status: 400 });

  // Το Publish ολοκληρώνεται λίγο μετά το κλικ: περιμένουμε έως ~10 δευτερόλεπτα
  let user: ApprovedUser | null = null;
  for (let i = 0; i < 10; i++) {
    user = await sanity.fetch<ApprovedUser | null>(
      `*[_type == "user" && _id == $id][0]{_id, _rev, isApproved, approvalEmailSentAt, email, fullName, companyName, username, locale}`,
      { id },
    );
    if (user?.isApproved) break;
    await sleep(1000);
  }
  if (!user?.isApproved || user.approvalEmailSentAt || !user.email) return NextResponse.json({ sent: false });
  if (!canEmailCustomers()) return NextResponse.json({ sent: false, reason: "noDomain" });

  try {
    // ifRevisionId: αν πατηθεί δύο φορές ταυτόχρονα, φεύγει ένα μόνο email
    await sanity.patch(user._id).ifRevisionId(user._rev).set({ approvalEmailSentAt: new Date().toISOString() }).commit();
  } catch {
    return NextResponse.json({ sent: false });
  }

  const en = user.locale === "en";
  const shopUrl = `${siteUrl()}${en ? "/en" : ""}`;
  await emailCustomer(
    user.email,
    en ? "Your B2B account has been approved – Angeles Workshop" : "Ο B2B λογαριασμός σας εγκρίθηκε – Angeles Workshop",
    emailLayout(
      en ? "Your account has been approved" : "Ο λογαριασμός σας εγκρίθηκε",
      `<p>${en ? "Hello" : "Γεια σας"} ${esc(user.fullName || user.username)},</p>
       <p>${
         en
           ? `The wholesale account of <strong>${esc(user.companyName)}</strong> is now active. You can sign in to see our wholesale prices and place orders.`
           : `Ο λογαριασμός χονδρικής της επιχείρησης <strong>${esc(user.companyName)}</strong> ενεργοποιήθηκε. Μπορείτε να συνδεθείτε για να δείτε τις τιμές χονδρικής και να κάνετε παραγγελίες.`
       }</p>
       <p>${en ? "Username" : "Όνομα χρήστη"}: <strong>${esc(user.username)}</strong></p>
       ${button(shopUrl, en ? "VISIT THE SHOP" : "ΕΠΙΣΚΕΨΗ ΣΤΟ ΚΑΤΑΣΤΗΜΑ")}
       <p style="color:#888;font-size:13px;margin-top:24px">${
         en
           ? "If you have forgotten your password, use “Forgot your password?” on the sign-in form. You can reply to this email with any question."
           : "Αν ξεχάσατε τον κωδικό σας, χρησιμοποιήστε το «Ξεχάσατε τον κωδικό;» στη φόρμα σύνδεσης. Για οποιαδήποτε απορία, απαντήστε σε αυτό το email."
       }</p>`,
    ),
  );
  return NextResponse.json({ sent: true });
}
