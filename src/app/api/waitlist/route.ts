import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  productId: z.string(),
  email: z.string().email(),
});

export async function POST(req: NextRequest) {
  try {
    const { productId, email } = schema.parse(await req.json());
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) return NextResponse.json({ error: "Ürün yok" }, { status: 404 });

    await prisma.waitlistEntry.upsert({
      where: { productId_email: { productId, email } },
      update: {},
      create: { productId, email },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Geçersiz e-posta" }, { status: 400 });
  }
}
