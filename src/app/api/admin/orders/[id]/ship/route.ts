import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, signOrderLink } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildTrackingUrl } from "@/lib/shipping";
import { sendShippingEmail } from "@/lib/email";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, ctx: Ctx) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  const { carrier, trackingNumber } = await req.json();
  if (!carrier || !trackingNumber) {
    return NextResponse.json({ error: "Kargo bilgisi eksik" }, { status: 400 });
  }

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return NextResponse.json({ error: "Yok" }, { status: 404 });

  const trackingUrl = buildTrackingUrl(carrier, trackingNumber);

  await prisma.order.update({
    where: { id },
    data: {
      status: "SHIPPED",
      carrier,
      trackingNumber,
      trackingUrl,
      shippedAt: new Date(),
    },
  });

  await prisma.orderEvent.create({
    data: {
      orderId: id,
      type: "shipped",
      title: "Kargoda",
      detail: `${carrier} · ${trackingNumber}`,
    },
  });

  const signed = await signOrderLink(order.accessToken);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const trackUrl = `${appUrl}/siparis/${order.accessToken}?s=${encodeURIComponent(signed)}`;

  await sendShippingEmail({
    to: order.email,
    orderNumber: order.orderNumber,
    fullName: order.fullName,
    carrier,
    trackingNumber,
    trackingUrl,
    trackUrl,
  });

  return NextResponse.json({ ok: true });
}
