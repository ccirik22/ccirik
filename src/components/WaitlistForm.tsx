"use client";

import { useState } from "react";

export function WaitlistForm({ productId, eta }: { productId: string; eta?: string | null }) {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  return (
    <form
      className="mt-4 space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setLoading(true);
        setMsg("");
        const res = await fetch("/api/waitlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId, email }),
        });
        const data = await res.json();
        setLoading(false);
        setMsg(data.ok ? "Listeye alındın — stok gelince yazarız." : data.error || "Hata");
        if (data.ok) setEmail("");
      }}
    >
      <p className="text-sm text-bone-dim">
        Ön sipariş / stok kuyruğu{eta ? ` · tahmini ${eta}` : ""}
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          className="input"
          type="email"
          required
          placeholder="E-posta"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button className="btn btn-ghost shrink-0" disabled={loading}>
          {loading ? "..." : "Haberdar et"}
        </button>
      </div>
      {msg && <p className="text-sm text-signal">{msg}</p>}
    </form>
  );
}
