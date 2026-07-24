import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatTry } from "@/lib/money";
import { OrderTimeline } from "@/components/OrderTimeline";
import { AdminOrderActions } from "@/components/AdminOrderActions";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function AdminOrderPage({ params }: Props) {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");

  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: true,
      events: { orderBy: { createdAt: "asc" } },
      refunds: true,
      paymentLogs: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!order) notFound();

  const refunded = order.refunds.reduce((s, r) => s + r.amountTry, 0);
  const maxRefundTry = Math.max(0, order.totalTry - refunded);
  const canShip = ["PAID", "PREPARING"].includes(order.status);
  const canRefund =
    !!order.stripePaymentId &&
    maxRefundTry > 0 &&
    !["PENDING_PAYMENT", "CANCELLED", "REFUNDED"].includes(order.status);

  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-5 pb-20 pt-28 lg:grid-cols-2 md:px-8">
      <div>
        <Link href="/admin" className="text-sm text-mute hover:text-signal">
          ← Panel
        </Link>
        <h1 className="mt-4 font-[family-name:var(--font-syne)] text-3xl">{order.orderNumber}</h1>
        <p className="mt-1 text-bone-dim">
          {order.status} ·{" "}
          <a href={`/siparis/${order.accessToken}`} className="text-signal hover:underline">
            Müşteri takip sayfası
          </a>
        </p>

        <div className="mt-8">
          <OrderTimeline events={order.events} status={order.status} />
        </div>

        <ul className="mt-8 space-y-2 border border-line bg-ink-2 p-4 text-sm">
          {order.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-3">
              <span>
                {i.productName} × {i.quantity}
                {i.refundedQty > 0 && (
                  <span className="text-danger"> (iade {i.refundedQty})</span>
                )}
              </span>
              <span>{formatTry(i.lineTotal)}</span>
            </li>
          ))}
          <li className="flex justify-between border-t border-line pt-2 font-medium">
            <span>Toplam</span>
            <span>{formatTry(order.totalTry)}</span>
          </li>
        </ul>
      </div>

      <div className="space-y-6">
        <AdminOrderActions
          orderId={order.id}
          canShip={canShip}
          canRefund={canRefund}
          maxRefundTry={maxRefundTry}
          items={order.items}
        />

        <div className="border border-line bg-ink-2 p-4 text-sm text-bone-dim">
          <p className="text-xs uppercase tracking-wider text-mute">Adres</p>
          <p className="mt-2 text-bone">{order.fullName}</p>
          <p>{order.email}</p>
          <p>{order.phone}</p>
          <p className="mt-2">
            {order.addressLine1}
            {order.addressLine2 ? `, ${order.addressLine2}` : ""}
          </p>
          <p>
            {order.district ? `${order.district}, ` : ""}
            {order.city} {order.postalCode}
          </p>
        </div>

        {order.refunds.length > 0 && (
          <div className="border border-line p-4 text-sm">
            <p className="text-xs uppercase tracking-wider text-mute">İadeler</p>
            <ul className="mt-2 space-y-1">
              {order.refunds.map((r) => (
                <li key={r.id}>
                  {formatTry(r.amountTry)} — {r.reason || "—"}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="border border-line p-4 text-sm">
          <p className="text-xs uppercase tracking-wider text-mute">Webhook / ödeme log</p>
          <ul className="mt-2 max-h-48 overflow-y-auto space-y-1 text-bone-dim">
            {order.paymentLogs.map((l) => (
              <li key={l.id}>
                {l.eventType} · {l.success ? "ok" : "fail"}
              </li>
            ))}
            {order.paymentLogs.length === 0 && <li>Log yok</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}
