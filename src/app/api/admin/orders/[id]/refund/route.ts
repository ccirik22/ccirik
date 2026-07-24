import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, ctx: Ctx) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  const body = await req.json();
  const amountTry = Number(body.amountTry);
  const reason = body.reason as string | undefined;
  const orderItemId = body.orderItemId as string | undefined;
  const quantity = body.quantity ? Number(body.quantity) : undefined;

  if (!amountTry || amountTry <= 0) {
    return NextResponse.json({ error: "Tutar geçersiz" }, { status: 400 });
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

  await prisma.$transaction(async (tx) => {
    await tx.refund.create({
      data: {
        orderId: order.id,
        amountTry,
        reason: reason || null,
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

    const newTotal = already + amountTry;
    await tx.order.update({
      where: { id: order.id },
      data: {
        status: newTotal >= order.totalTry ? "REFUNDED" : "PARTIALLY_REFUNDED",
      },
    });

    await tx.orderEvent.create({
      data: {
        orderId: order.id,
        type: "refund",
        title: newTotal >= order.totalTry ? "Tam iade" : "Kısmi iade",
        detail: `${(amountTry / 100).toFixed(2)} TRY · ${reason || ""}`.trim(),
      },
    });

    await tx.paymentLog.create({
      data: {
        orderId: order.id,
        eventType: "refund.created",
        payload: { id: refund.id, amount: amountTry },
        success: true,
      },
    });
  });

  return NextResponse.json({ ok: true });
}
