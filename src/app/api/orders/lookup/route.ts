import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  email: z.string().email(),
  orderNumber: z.string().min(5),
});

export async function POST(req: NextRequest) {
  try {
    const { email, orderNumber } = schema.parse(await req.json());
    const order = await prisma.order.findFirst({
      where: {
        email: { equals: email, mode: "insensitive" },
        orderNumber: { equals: orderNumber.trim(), mode: "insensitive" },
      },
    });
    if (!order) {
      return NextResponse.json({ error: "Sipariş bulunamadı" }, { status: 404 });
    }
    return NextResponse.json({ accessToken: order.accessToken });
  } catch {
    return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });
  }
}
