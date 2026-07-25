"use client";

import { useEffect, useState } from "react";
import { OrderTimeline } from "@/components/OrderTimeline";
import { formatTry } from "@/lib/money";
import type { Order, OrderEvent, OrderItem } from "@prisma/client";

type OrderPayload = Order & { items: OrderItem[]; events: OrderEvent[] };

export function OrderTracker({
  initial,
  accessToken,
  shouldConfirm,
}: {
  initial: OrderPayload;
  accessToken: string;
  shouldConfirm: boolean;
}) {
  const [order, setOrder] = useState(initial);
  const [confirming, setConfirming] = useState(shouldConfirm);

  useEffect(() => {
    if (!shouldConfirm) return;
    fetch("/api/orders/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accessToken }),
    })
      .then((r) => r.json())
      .then(async () => {
        const res = await fetch(`/api/orders/${accessToken}`);
        if (res.ok) setOrder(await res.json());
      })
      .finally(() => setConfirming(false));
  }, [shouldConfirm, accessToken]);

  return (
    <div className="mx-auto grid max-w-7xl gap-12 px-5 pb-20 pt-28 lg:grid-cols-2 md:px-8">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-mute">Sipariş</p>
        <h1 className="mt-2 font-[family-name:var(--font-syne)] text-4xl">{order.orderNumber}</h1>
        {confirming && <p className="mt-3 text-signal">Ödeme doğrulanıyor…</p>}
        <p className="mt-4 text-bone-dim">
          Merhaba {order.fullName}. Bu sayfa giriş gerektirmez — linkini sakla.
        </p>

        {(order.status === "REFUNDED" || order.status === "CANCELLED") && (
          <div className="mt-6 border border-danger/40 bg-danger/10 p-4">
            <p className="font-[family-name:var(--font-syne)] text-lg text-danger">Sipariş iptal edildi</p>
            <p className="mt-2 text-sm text-bone-dim">
              {latestRefundDetail(order.events) || "Ödemen iade sürecine alındı."}
            </p>
          </div>
        )}
        {order.status === "PARTIALLY_REFUNDED" && (
          <div className="mt-6 border border-danger/40 bg-danger/10 p-4">
            <p className="font-[family-name:var(--font-syne)] text-lg text-danger">Kısmi iade yapıldı</p>
            <p className="mt-2 text-sm text-bone-dim">
              {latestRefundDetail(order.events) || "Siparişinin bir kısmı iade edildi."}
            </p>
          </div>
        )}

        <div className="mt-8">
          <h2 className="mb-4 text-xs uppercase tracking-wider text-mute">Timeline</h2>
          <OrderTimeline events={order.events} status={order.status} />
        </div>

        {order.trackingNumber && (
          <div className="mt-8 border border-line bg-ink-2 p-4">
            <p className="text-xs uppercase tracking-wider text-mute">Kargo</p>
            <p className="mt-2">
              {order.carrier} · {order.trackingNumber}
            </p>
            {order.trackingUrl && (
              <a
                href={order.trackingUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-block text-signal hover:underline"
              >
                Kargo firmasında takip et →
              </a>
            )}
          </div>
        )}
      </div>

      <aside className="space-y-4">
        <div className="border border-line bg-ink-2 p-4">
          <p className="text-xs uppercase tracking-wider text-mute">Kalemler</p>
          <ul className="mt-3 space-y-2 text-sm">
            {order.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3">
                <span className="text-bone-dim">
                  {i.productName} × {i.quantity}
                </span>
                <span>{formatTry(i.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 space-y-1 border-t border-line pt-3 text-sm text-bone-dim">
            <div className="flex justify-between">
              <span>Ara toplam</span>
              <span>{formatTry(order.subtotalTry)}</span>
            </div>
            <div className="flex justify-between">
              <span>KDV (dahil)</span>
              <span>{formatTry(order.taxTry)}</span>
            </div>
            <div className="flex justify-between">
              <span>Kargo</span>
              <span>{order.shippingTry === 0 ? "Ücretsiz" : formatTry(order.shippingTry)}</span>
            </div>
            <div className="flex justify-between pt-2 text-base text-bone">
              <span>Toplam</span>
              <span>{formatTry(order.totalTry)}</span>
            </div>
          </div>
        </div>

        <div className="border border-line bg-ink-2 p-4 text-sm text-bone-dim">
          <p className="text-xs uppercase tracking-wider text-mute">Teslimat</p>
          <p className="mt-2 text-bone">{order.fullName}</p>
          <p>{order.addressLine1}</p>
          {order.addressLine2 && <p>{order.addressLine2}</p>}
          <p>
            {order.district ? `${order.district}, ` : ""}
            {order.city}
          </p>
          <p className="mt-2">
            Tahmini: {order.shippingDaysMin}–{order.shippingDaysMax} iş günü
          </p>
          <p className="mt-2">{order.email}</p>
        </div>
      </aside>
    </div>
  );
}

function latestRefundDetail(events: OrderEvent[]) {
  const refund = [...events].reverse().find((e) => e.type === "refund" || e.type === "cancelled");
  return refund?.detail || null;
}
