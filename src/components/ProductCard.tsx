import Link from "next/link";
import Image from "next/image";
import { formatTry } from "@/lib/money";
import type { Product } from "@prisma/client";

export function ProductCard({ product }: { product: Product }) {
  const isPreorder = product.status === "PREORDER" || product.stock <= 0;

  return (
    <Link href={`/urun/${product.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden bg-ink-3">
        <Image
          src={product.imageUrl}
          alt={product.name}
          fill
          sizes="(max-width:768px) 100vw, 33vw"
          className="object-cover transition duration-700 group-hover:scale-105"
        />
        {isPreorder && (
          <span className="absolute left-3 top-3 bg-ink/80 px-2 py-1 text-[11px] uppercase tracking-wider text-signal">
            Ön sipariş
          </span>
        )}
      </div>
      <div className="mt-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wider text-mute">{product.category}</p>
          <h3 className="mt-1 font-[family-name:var(--font-syne)] text-lg leading-tight">{product.name}</h3>
        </div>
        <p className="shrink-0 text-sm text-bone-dim">{formatTry(product.priceTry)}</p>
      </div>
    </Link>
  );
}
