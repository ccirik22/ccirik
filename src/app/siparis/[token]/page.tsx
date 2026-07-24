import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { OrderTracker } from "@/components/OrderTracker";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ paid?: string; s?: string }>;
};

export default async function OrderPage({ params, searchParams }: Props) {
  const { token } = await params;
  const sp = await searchParams;

  const order = await prisma.order.findUnique({
    where: { accessToken: token },
    include: {
      items: true,
      events: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!order) notFound();

  return (
    <OrderTracker
      initial={order}
      accessToken={token}
      shouldConfirm={sp.paid === "1" && order.status === "PENDING_PAYMENT"}
    />
  );
}
