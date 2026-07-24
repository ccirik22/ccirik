"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { cartSubtotal, readCart, type CartLine, writeCart } from "@/lib/cart";
import { CostBreakdown } from "@/components/CostBreakdown";
import { getShippingQuote } from "@/lib/shipping";
import { formatTry } from "@/lib/money";

export default function CheckoutPage() {
  const router = useRouter();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    email: "",
    fullName: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "İstanbul",
    district: "",
    postalCode: "",
  });

  useEffect(() => {
    const cart = readCart();
    if (cart.length === 0) router.replace("/cart");
    setLines(cart);
  }, [router]);

  const subtotal = cartSubtotal(lines);
  const quote = useMemo(() => getShippingQuote(form.city, subtotal), [form.city, subtotal]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Checkout başarısız");
      writeCart([]);
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Hata");
      setLoading(false);
    }
  }

  if (lines.length === 0) return null;

  return (
    <div className="mx-auto grid max-w-7xl gap-12 px-5 pb-20 pt-28 lg:grid-cols-2 md:px-8">
      <form onSubmit={onSubmit} className="space-y-4">
        <h1 className="font-[family-name:var(--font-syne)] text-4xl">Checkout</h1>
        <p className="text-sm text-bone-dim">
          Stripe test ödeme. Kart: 4242 4242 4242 4242 · herhangi tarih/CVC
        </p>

        <Field label="E-posta" type="email" required value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
        <Field label="Ad soyad" required value={form.fullName} onChange={(v) => setForm({ ...form, fullName: v })} />
        <Field label="Telefon" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
        <Field label="Adres" required value={form.addressLine1} onChange={(v) => setForm({ ...form, addressLine1: v })} />
        <Field label="Adres satır 2" value={form.addressLine2} onChange={(v) => setForm({ ...form, addressLine2: v })} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Şehir" required value={form.city} onChange={(v) => setForm({ ...form, city: v })} />
          <Field label="İlçe" value={form.district} onChange={(v) => setForm({ ...form, district: v })} />
        </div>
        <Field label="Posta kodu" value={form.postalCode} onChange={(v) => setForm({ ...form, postalCode: v })} />

        {error && <p className="text-sm text-danger">{error}</p>}

        <button className="btn btn-signal w-full" disabled={loading}>
          {loading ? "Yönlendiriliyor…" : `Öde · ${formatTry(subtotal + quote.feeTry)}`}
        </button>
      </form>

      <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
        <div className="border border-line bg-ink-2 p-4">
          <p className="text-xs uppercase tracking-wider text-mute">Sipariş özeti</p>
          <ul className="mt-3 space-y-2 text-sm">
            {lines.map((l) => (
              <li key={l.productId} className="flex justify-between gap-3 text-bone-dim">
                <span>
                  {l.name} × {l.quantity}
                </span>
                <span className="text-bone">{formatTry(l.priceTry * l.quantity)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-bone-dim">
            Kargo: {quote.daysMin}–{quote.daysMax} iş günü ({form.city || "—"})
          </p>
        </div>
        <CostBreakdown subtotalTry={subtotal} shippingTry={quote.feeTry} shippingFree={quote.free} />
      </aside>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input
        className="input"
        type={type}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
