import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { breakdownTaxInclusive, getShippingQuote } from "@/lib/shipping";
import {
  generateOrderAccessToken,
  generateOrderNumber,
  signOrderLink,
} from "@/lib/auth";

const schema = z.object({
  email: z.string().email(),
  fullName: z.string().min(2),
  phone: z.string().optional(),
  addressLine1: z.string().min(3),
  addressLine2: z.string().optional(),
  city: z.string().min(2),
  district: z.string().optional(),
  postalCode: z.string().optional(),
  items: z.array(z.object({ productId: z.string(), quantity: z.number().int().positive() })).min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = schema.parse(await req.json());
    const ids = body.items.map((i) => i.productId);
    const products = await prisma.product.findMany({ where: { id: { in: ids } } });
    if (products.length !== ids.length) {
      return NextResponse.json({ error: "Ürün bulunamadı" }, { status: 400 });
    }

    let subtotalTry = 0;
    const lineData: {
      productId: string;
      productName: string;
      productSlug: string;
      unitPrice: number;
      quantity: number;
      lineTotal: number;
    }[] = [];

    for (const item of body.items) {
      const p = products.find((x) => x.id === item.productId)!;
      if (p.status === "ARCHIVED") {
        return NextResponse.json({ error: `${p.name} satışta değil` }, { status: 400 });
      }
      if (p.stock < item.quantity && p.status !== "PREORDER") {
        return NextResponse.json({ error: `${p.name} stok yetersiz` }, { status: 400 });
      }
      const lineTotal = p.priceTry * item.quantity;
      subtotalTry += lineTotal;
      lineData.push({
        productId: p.id,
        productName: p.name,
        productSlug: p.slug,
        unitPrice: p.priceTry,
        quantity: item.quantity,
        lineTotal,
      });
    }

    const quote = getShippingQuote(body.city, subtotalTry);
    const { taxTry } = breakdownTaxInclusive(subtotalTry);
    const totalTry = subtotalTry + quote.feeTry;
    const accessToken = generateOrderAccessToken();
    const orderNumber = generateOrderNumber();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    const order = await prisma.order.create({
      data: {
        orderNumber,
        email: body.email,
        fullName: body.fullName,
        phone: body.phone || null,
        addressLine1: body.addressLine1,
        addressLine2: body.addressLine2 || null,
        city: body.city,
        district: body.district || null,
        postalCode: body.postalCode || null,
        subtotalTry,
        shippingTry: quote.feeTry,
        taxTry,
        totalTry,
        shippingDaysMin: quote.daysMin,
        shippingDaysMax: quote.daysMax,
        accessToken,
        items: { create: lineData },
        events: {
          create: {
            type: "created",
            title: "Sipariş oluşturuldu",
            detail: "Ödeme bekleniyor",
          },
        },
      },
    });

    const signed = await signOrderLink(accessToken);
    const successUrl = `${appUrl}/siparis/${accessToken}?s=${encodeURIComponent(signed)}&paid=1`;
    const cancelUrl = `${appUrl}/checkout?cancelled=1`;

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: body.email,
      success_url: successUrl,
      cancel_url: cancelUrl,
      client_reference_id: order.id,
      metadata: { orderId: order.id, orderNumber },
      line_items: [
        ...lineData.map((l) => ({
          quantity: l.quantity,
          price_data: {
            currency: "try",
            unit_amount: l.unitPrice,
            product_data: { name: l.productName },
          },
        })),
        ...(quote.feeTry > 0
          ? [
              {
                quantity: 1,
                price_data: {
                  currency: "try",
                  unit_amount: quote.feeTry,
                  product_data: { name: "Kargo" },
                },
              },
            ]
          : []),
      ],
    });

    await prisma.order.update({
      where: { id: order.id },
      data: { stripeSessionId: session.id },
    });

    return NextResponse.json({ url: session.url, orderId: order.id });
  } catch (err) {
    console.error(err);
    const message = err instanceof z.ZodError ? "Form eksik veya hatalı" : "Checkout hatası";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
