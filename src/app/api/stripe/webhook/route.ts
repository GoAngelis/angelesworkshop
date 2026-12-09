import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { finalizeOrder, stripe } from "@/lib/orders";

// Προαιρετικό: αν ορίσετε STRIPE_WEBHOOK_SECRET, το Stripe ενημερώνει απευθείας
// για κάθε πληρωμή. Έτσι η παραγγελία ολοκληρώνεται ακόμη κι αν ο πελάτης
// κλείσει τον browser πριν φτάσει στη σελίδα επιβεβαίωσης.
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "not configured" }, { status: 404 });

  const signature = request.headers.get("stripe-signature") ?? "";
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return NextResponse.json({ error: "bad signature" }, { status: 400 });
  }

  if (event.type === "payment_intent.succeeded") {
    await finalizeOrder((event.data.object as Stripe.PaymentIntent).id, null);
  }
  return NextResponse.json({ received: true });
}
