import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashSessionId } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const productId = req.nextUrl.searchParams.get("productId");
  if (!productId) return NextResponse.json({ viewers: 0, cartAdds: 0 });

  const since = new Date(Date.now() - 15 * 60 * 1000);

  const [viewers, cartAdds] = await Promise.all([
    prisma.productView.groupBy({
      by: ["sessionId"],
      where: { productId, createdAt: { gte: since } },
    }),
    prisma.cartPulse.count({
      where: { productId, action: "cart", createdAt: { gte: since } },
    }),
  ]);

  return NextResponse.json({ viewers: viewers.length, cartAdds });
}

export async function POST(req: NextRequest) {
  const { productId, sessionId, action } = await req.json();
  if (!productId || !sessionId) {
    return NextResponse.json({ error: "Eksik" }, { status: 400 });
  }

  const sid = hashSessionId(sessionId);
  const since = new Date(Date.now() - 15 * 60 * 1000);

  if (action === "cart") {
    await prisma.cartPulse.create({
      data: { productId, sessionId: sid, action: "cart" },
    });
  } else {
    await prisma.productView.create({
      data: { productId, sessionId: sid },
    });
  }

  const [viewers, cartAdds] = await Promise.all([
    prisma.productView.groupBy({
      by: ["sessionId"],
      where: { productId, createdAt: { gte: since } },
    }),
    prisma.cartPulse.count({
      where: { productId, action: "cart", createdAt: { gte: since } },
    }),
  ]);

  return NextResponse.json({ viewers: viewers.length, cartAdds });
}
