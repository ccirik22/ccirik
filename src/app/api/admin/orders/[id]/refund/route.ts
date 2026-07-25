import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, signOrderLink } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { sendRefundEmail } from "@/lib/email";
import { formatTry } from "@/lib/money";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, ctx: Ctx) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  const body = await req.json();
  const amountTry = Number(body.amountTry);
  const reason = (body.reason as string | undefined)?.trim() || "";
  const orderItemId = body.orderItemId as string | undefined;
  const quantity = body.quantity ? Number(body.quantity) : undefined;

  if (!amountTry || amountTry <= 0) {
    return NextResponse.json({ error: "Tutar geçersiz" }, { status: 400 });
  }
  if (!reason) {
    return NextResponse.json({ error: "İade nedeni zorunlu" }, { status: 400 });
  }

  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true, refunds: true },
  });
  if (!order?.stripePaymentId) {
    return NextResponse.json({ error: "Ödeme yok" }, { status: 400 });
  }

  const already = order.refunds.reduce((s, r) => s + r.amountTry, 0);
  if (amountTry > order.totalTry - already) {
    return NextResponse.json({ error: "İade tutarı fazla" }, { status: 400 });
  }

  const refund = await stripe.refunds.create({
    payment_intent: order.stripePaymentId,
    amount: amountTry,
    reason: "requested_by_customer",
    metadata: { orderId: order.id, orderNumber: order.orderNumber },
  });

  const newTotal = already + amountTry;
  const fullRefund = newTotal >= order.totalTry;

  await prisma.$transaction(async (tx) => {
    await tx.refund.create({
      data: {
        orderId: order.id,
        amountTry,
        reason,
        stripeRefundId: refund.id,
      },
    });

    if (orderItemId && quantity) {
      const item = order.items.find((i) => i.id === orderItemId);
      if (item) {
        await tx.orderItem.update({
          where: { id: item.id },
          data: { refundedQty: Math.min(item.quantity, item.refundedQty + quantity) },
        });
      }
    }

    await tx.order.update({
      where: { id: order.id },
      data: {
        status: fullRefund ? "REFUNDED" : "PARTIALLY_REFUNDED",
      },
    });

    await tx.orderEvent.create({
      data: {
        orderId: order.id,
        type: "refund",
        title: fullRefund ? "Sipariş iptal edildi / iade" : "Kısmi iade",
        detail: fullRefund
          ? `Neden: ${reason} · İade: ${formatTry(amountTry)}`
          : `Neden: ${reason} · İade: ${formatTry(amountTry)}`,
      },
    });

    await tx.paymentLog.create({
      data: {
        orderId: order.id,
        eventType: "refund.created",
        payload: { id: refund.id, amount: amountTry, reason },
        success: true,
      },
    });
  });

  const signed = await signOrderLink(order.accessToken);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const trackUrl = `${appUrl}/siparis/${order.accessToken}?s=${encodeURIComponent(signed)}`;

  await sendRefundEmail({
    to: order.email,
    orderNumber: order.orderNumber,
    fullName: order.fullName,
    amountTry,
    reason,
    fullRefund,
    trackUrl,
  });

  return NextResponse.json({ ok: true });
}
