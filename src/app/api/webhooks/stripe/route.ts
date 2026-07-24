import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { signOrderLink } from "@/lib/auth";

export const runtime = "nodejs";

async function fulfillOrder(session: Stripe.Checkout.Session) {
  const orderId = session.metadata?.orderId || session.client_reference_id;
  if (!orderId) return;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });
  if (!order || order.status !== "PENDING_PAYMENT") return;

  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: order.id },
      data: {
        status: "PAID",
        paidAt: new Date(),
        stripePaymentId:
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : session.payment_intent?.id || null,
      },
    });

    await tx.orderEvent.create({
      data: {
        orderId: order.id,
        type: "paid",
        title: "Ödeme alındı",
        detail: `Stripe · ${session.id}`,
      },
    });

    await tx.orderEvent.create({
      data: {
        orderId: order.id,
        type: "preparing",
        title: "Hazırlanıyor",
        detail: "Sipariş paketlenmeye alındı",
      },
    });

    await tx.order.update({
      where: { id: order.id },
      data: { status: "PREPARING" },
    });

    for (const item of order.items) {
      if (!item.productId) continue;
      await tx.product.updateMany({
        where: { id: item.productId, stock: { gte: item.quantity } },
        data: { stock: { decrement: item.quantity } },
      });
    }

    await tx.paymentLog.create({
      data: {
        orderId: order.id,
        eventType: "checkout.session.completed",
        payload: session as unknown as object,
        success: true,
      },
    });
  });

  const signed = await signOrderLink(order.accessToken);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const trackUrl = `${appUrl}/siparis/${order.accessToken}?s=${encodeURIComponent(signed)}`;

  await sendOrderConfirmationEmail({
    to: order.email,
    orderNumber: order.orderNumber,
    fullName: order.fullName,
    totalTry: order.totalTry,
    trackUrl,
    paidAt: new Date(),
    items: order.items.map((i) => ({
      name: i.productName,
      quantity: i.quantity,
      lineTotal: i.lineTotal,
    })),
  });
}

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  let event: Stripe.Event;

  try {
    if (secret && sig) {
      event = stripe.webhooks.constructEvent(body, sig, secret);
    } else {
      // Lokal demo: imza yoksa JSON parse (sadece development)
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Webhook secret gerekli" }, { status: 400 });
      }
      event = JSON.parse(body) as Stripe.Event;
    }
  } catch (err) {
    console.error("Webhook verify fail", err);
    await prisma.paymentLog.create({
      data: {
        eventType: "webhook.error",
        payload: { error: String(err) },
        success: false,
      },
    });
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      await fulfillOrder(session);
    } else {
      await prisma.paymentLog.create({
        data: {
          eventType: event.type,
          payload: event.data.object as object,
          success: true,
        },
      });
    }
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Handler error" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
