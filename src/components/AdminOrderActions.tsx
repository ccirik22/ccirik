"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const CARRIERS = ["Yurtiçi", "Aras", "MNG", "PTT", "Sürat"];

export function AdminOrderActions({
  orderId,
  canShip,
  canRefund,
  maxRefundTry,
  items,
}: {
  orderId: string;
  canShip: boolean;
  canRefund: boolean;
  maxRefundTry: number;
  items: { id: string; productName: string; quantity: number; refundedQty: number; unitPrice: number }[];
}) {
  const router = useRouter();
  const [carrier, setCarrier] = useState("Yurtiçi");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [refundAmount, setRefundAmount] = useState(String(maxRefundTry / 100));
  const [refundItemId, setRefundItemId] = useState(items[0]?.id || "");
  const [refundQty, setRefundQty] = useState("1");
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  async function ship() {
    setLoading(true);
    setMsg("");
    const res = await fetch(`/api/admin/orders/${orderId}/ship`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ carrier, trackingNumber }),
    });
    const data = await res.json();
    setLoading(false);
    setMsg(res.ok ? "Kargo kaydedildi, müşteriye mail gitti." : data.error || "Hata");
    if (res.ok) router.refresh();
  }

  async function refund() {
    if (!reason.trim()) {
      setMsg("İade nedeni zorunlu.");
      return;
    }
    setLoading(true);
    setMsg("");
    const res = await fetch(`/api/admin/orders/${orderId}/refund`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amountTry: Math.round(parseFloat(refundAmount) * 100),
        orderItemId: refundItemId || undefined,
        quantity: parseInt(refundQty, 10) || undefined,
        reason: reason.trim(),
      }),
    });
    const data = await res.json();
    setLoading(false);
    setMsg(res.ok ? "İade işlendi, müşteriye mail gönderildi." : data.error || "Hata");
    if (res.ok) router.refresh();
  }

  async function markDelivered() {
    setLoading(true);
    const res = await fetch(`/api/admin/orders/${orderId}/deliver`, { method: "POST" });
    setLoading(false);
    setMsg(res.ok ? "Teslim işaretlendi." : "Hata");
    if (res.ok) router.refresh();
  }

  return (
    <div className="space-y-8">
      {canShip && (
        <div className="border border-line bg-ink-2 p-4 space-y-3">
          <p className="text-xs uppercase tracking-wider text-mute">Kargo takip no</p>
          <select className="input" value={carrier} onChange={(e) => setCarrier(e.target.value)}>
            {CARRIERS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            className="input"
            placeholder="Takip numarası"
            value={trackingNumber}
            onChange={(e) => setTrackingNumber(e.target.value)}
          />
          <button className="btn btn-signal" disabled={loading || !trackingNumber} onClick={ship}>
            Kargoya ver & mail at
          </button>
        </div>
      )}

      <div className="border border-line bg-ink-2 p-4">
        <button className="btn btn-ghost" disabled={loading} onClick={markDelivered}>
          Teslim edildi işaretle
        </button>
      </div>

      {canRefund && (
        <div className="border border-line bg-ink-2 p-4 space-y-3">
          <p className="text-xs uppercase tracking-wider text-mute">Kısmi / kalem iade</p>
          <select className="input" value={refundItemId} onChange={(e) => setRefundItemId(e.target.value)}>
            {items.map((i) => (
              <option key={i.id} value={i.id}>
                {i.productName} (kalan {i.quantity - i.refundedQty})
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input
              className="input"
              type="number"
              min={1}
              value={refundQty}
              onChange={(e) => setRefundQty(e.target.value)}
              placeholder="Adet"
            />
            <input
              className="input"
              type="number"
              step="0.01"
              value={refundAmount}
              onChange={(e) => setRefundAmount(e.target.value)}
              placeholder="Tutar TRY"
            />
          </div>
          <input
            className="input"
            placeholder="İade nedeni (zorunlu)"
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <button className="btn btn-ghost" disabled={loading || !reason.trim()} onClick={refund}>
            İade et & müşteriye mail at
          </button>
        </div>
      )}

      {msg && <p className="text-sm text-signal">{msg}</p>}
    </div>
  );
}
