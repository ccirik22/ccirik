"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function OrderLookupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  return (
    <div className="mx-auto max-w-lg px-5 pb-20 pt-28 md:px-8">
      <h1 className="font-[family-name:var(--font-syne)] text-4xl">Sipariş takip</h1>
      <p className="mt-3 text-bone-dim">
        E-posta ve sipariş numarasıyla imzasız takip linkine ulaş.
      </p>
      <form
        className="mt-8 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setLoading(true);
          setError("");
          const res = await fetch("/api/orders/lookup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, orderNumber }),
          });
          const data = await res.json();
          setLoading(false);
          if (!res.ok) {
            setError(data.error || "Bulunamadı");
            return;
          }
          router.push(`/siparis/${data.accessToken}`);
        }}
      >
        <label className="block">
          <span className="label">E-posta</span>
          <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block">
          <span className="label">Sipariş no (CC-…)</span>
          <input className="input" required value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} />
        </label>
        {error && <p className="text-sm text-danger">{error}</p>}
        <button className="btn btn-signal w-full" disabled={loading}>
          {loading ? "…" : "Getir"}
        </button>
      </form>
    </div>
  );
}
