import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { signOrderLink } from "@/lib/auth";

/** Webhook yokken (lokal demo) success sayfasından çağrılır */
export async function POST(req: NextRequest) {
  const { accessToken } = await req.json();
  if (!accessToken) {
    return NextResponse.json({ error: "Token gerekli" }, { status: 400 });
  }

  const order = await prisma.order.findUnique({
    where: { accessToken },
    include: { items: true },
  });
  if (!order) return NextResponse.json({ error: "Sipariş yok" }, { status: 404 });

  if (order.status !== "PENDING_PAYMENT") {
    return NextResponse.json({ ok: true, status: order.status });
  }

  if (!order.stripeSessionId) {
    return NextResponse.json({ error: "Stripe session yok" }, { status: 400 });
  }

  const session = await stripe.checkout.sessions.retrieve(order.stripeSessionId);
  if (session.payment_status !== "paid") {
    return NextResponse.json({ ok: false, status: "unpaid" });
  }

  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: order.id },
      data: {
        status: "PREPARING",
        paidAt: new Date(),
        stripePaymentId:
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : session.payment_intent?.id || null,
      },
    });

    await tx.orderEvent.createMany({
      data: [
        {
          orderId: order.id,
          type: "paid",
          title: "Ödeme alındı",
          detail: `Stripe · ${session.id}`,
        },
        {
          orderId: order.id,
          type: "preparing",
          title: "Hazırlanıyor",
          detail: "Sipariş paketlenmeye alındı",
        },
      ],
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
        eventType: "checkout.session.confirm",
        payload: { id: session.id, payment_status: session.payment_status },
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

  return NextResponse.json({ ok: true, status: "PREPARING" });
}
