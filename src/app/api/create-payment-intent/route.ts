import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getShippingCost } from "@/utils/shipping"; // Βεβαιώσου ότι το path είναι σωστό

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2025-01-27.acacia" as any,
});

export async function POST(req: Request) {
  try {
    // Παίρνουμε το useOwnShipping από το body του request
    const { items, totalWeight, countryCode, useOwnShipping } = await req.json();

    // 1. Υπολογισμός συνολικής αξίας προϊόντων
    const subtotal = items.reduce((acc: number, item: any) => {
      return acc + (Number(item.price) * item.quantity);
    }, 0);

    // 2. Υπολογισμός μεταφορικών
    // Αν ο πελάτης επιλέξει δική του μεταφορική, το κόστος είναι 0.
    // Αλλιώς, καλούμε τη συνάρτηση που έχεις φτιάξει.
    let shippingCost = 0;
    if (!useOwnShipping) {
      shippingCost = getShippingCost(totalWeight, subtotal, countryCode);
    }

    // 3. Συνολικό ποσό σε cents (Stripe requirement)
    const totalAmount = Math.round((subtotal + shippingCost) * 100);

    // 4. Δημιουργία του Payment Intent με metadata για να ξέρεις τι έγινε
    const paymentIntent = await stripe.paymentIntents.create({
      amount: totalAmount,
      currency: "eur",
      automatic_payment_methods: {
        enabled: true,
      },
      metadata: {
        shippingMethod: useOwnShipping ? "customer_courier" : "standard",
        subtotal: subtotal.toString(),
        shippingCost: shippingCost.toString()
      }
    });

    return NextResponse.json({ clientSecret: paymentIntent.client_secret });
  } catch (error: any) {
    console.error("Stripe Backend Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}