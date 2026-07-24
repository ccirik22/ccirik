"use client";

import { useMemo, useState } from "react";
import type { Product } from "@prisma/client";
import { ProductCard } from "@/components/ProductCard";

type Props = {
  products: Product[];
};

export function CollectionBrowser({ products }: Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Tümü");

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category));
    return ["Tümü", ...Array.from(set).sort((a, b) => a.localeCompare(b, "tr"))];
  }, [products]);

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("tr-TR");
    return products.filter((p) => {
      const catOk = category === "Tümü" || p.category === category;
      if (!catOk) return false;
      if (!q) return true;
      const hay = `${p.name} ${p.description} ${p.category}`.toLocaleLowerCase("tr-TR");
      return hay.includes(q);
    });
  }, [products, query, category]);

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-mute">Koleksiyon</p>
          <h2 className="mt-2 font-[family-name:var(--font-syne)] text-3xl md:text-4xl">
            Seçili parçalar
          </h2>
        </div>

        <form
          className="flex w-full max-w-md gap-2"
          onSubmit={(e) => e.preventDefault()}
          role="search"
        >
          <input
            className="input"
            type="search"
            placeholder="Ürün ara…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Ürün ara"
          />
          <button type="submit" className="btn btn-signal shrink-0 px-5">
            Ara
          </button>
        </form>
      </div>

      <div className="mb-10 flex flex-wrap gap-2">
        {categories.map((c) => {
          const active = c === category;
          return (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`border px-3 py-1.5 text-sm transition ${
                active
                  ? "border-signal bg-signal text-ink"
                  : "border-line text-bone-dim hover:border-signal hover:text-signal"
              }`}
            >
              {c}
            </button>
          );
        })}
      </div>

      <p className="mb-6 text-sm text-bone-dim">
        {filtered.length} ürün
        {category !== "Tümü" ? ` · ${category}` : ""}
        {query.trim() ? ` · “${query.trim()}”` : ""}
      </p>

      {filtered.length === 0 ? (
        <p className="border border-line bg-ink-2 px-5 py-10 text-bone-dim">
          Eşleşen ürün yok. Aramayı veya kategoriyi değiştir.
        </p>
      ) : (
        <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
