"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  cartSubtotal,
  readCart,
  setQty,
  type CartLine,
} from "@/lib/cart";
import { formatTry } from "@/lib/money";
import { CostBreakdown } from "@/components/CostBreakdown";
import { getShippingQuote } from "@/lib/shipping";

export default function CartPage() {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [city, setCity] = useState("İstanbul");

  useEffect(() => {
    const sync = () => setLines(readCart());
    sync();
    window.addEventListener("ccirik-cart", sync);
    return () => window.removeEventListener("ccirik-cart", sync);
  }, []);

  const subtotal = cartSubtotal(lines);
  const quote = useMemo(() => getShippingQuote(city, subtotal), [city, subtotal]);

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-5 pb-20 pt-28 md:px-8">
        <h1 className="font-[family-name:var(--font-syne)] text-4xl">Sepet</h1>
        <p className="mt-4 text-bone-dim">Sepetin boş.</p>
        <Link href="/#koleksiyon" className="btn btn-signal mt-8 inline-flex">
          Alışverişe dön
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-7xl gap-12 px-5 pb-20 pt-28 lg:grid-cols-[1.2fr_0.8fr] md:px-8">
      <div>
        <h1 className="font-[family-name:var(--font-syne)] text-4xl">Sepet</h1>
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {lines.map((line) => (
            <li key={line.productId} className="flex gap-4 py-5">
              <div className="relative h-24 w-20 shrink-0 overflow-hidden bg-ink-3">
                <Image src={line.imageUrl} alt="" fill className="object-cover" sizes="80px" />
              </div>
              <div className="flex flex-1 flex-col">
                <Link href={`/urun/${line.slug}`} className="font-[family-name:var(--font-syne)] text-lg hover:text-signal">
                  {line.name}
                </Link>
                <p className="text-sm text-bone-dim">{formatTry(line.priceTry)}</p>
                <div className="mt-auto flex items-center gap-3">
                  <button
                    className="h-8 w-8 border border-line hover:border-signal"
                    onClick={() => setQty(line.productId, line.quantity - 1)}
                  >
                    −
                  </button>
                  <span>{line.quantity}</span>
                  <button
                    className="h-8 w-8 border border-line hover:border-signal"
                    onClick={() => setQty(line.productId, line.quantity + 1)}
                  >
                    +
                  </button>
                </div>
              </div>
              <p className="text-sm">{formatTry(line.priceTry * line.quantity)}</p>
            </li>
          ))}
        </ul>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
        <label className="block">
          <span className="label">Teslimat şehri (kargo tahmini)</span>
          <input className="input" value={city} onChange={(e) => setCity(e.target.value)} />
        </label>
        <p className="text-sm text-bone-dim">
          Tahmini teslimat: {quote.daysMin}–{quote.daysMax} iş günü
          {quote.free ? " · 1500₺ üzeri ücretsiz kargo" : ""}
        </p>
        <CostBreakdown
          subtotalTry={subtotal}
          shippingTry={quote.feeTry}
          shippingFree={quote.free}
        />
        <Link href="/checkout" className="btn btn-signal w-full">
          Ödemeye geç
        </Link>
      </aside>
    </div>
  );
}
