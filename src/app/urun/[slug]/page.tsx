import Image from "next/image";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatTry } from "@/lib/money";
import { AddToCartButton } from "@/components/AddToCartButton";
import { LivePresence } from "@/components/LivePresence";
import { WaitlistForm } from "@/components/WaitlistForm";
import { CostBreakdown } from "@/components/CostBreakdown";
import { getShippingQuote } from "@/lib/shipping";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const product = await prisma.product.findUnique({ where: { slug } });
  if (!product) return { title: "Ürün" };
  return { title: product.name, description: product.description };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await prisma.product.findUnique({ where: { slug } });
  if (!product) notFound();

  const quote = getShippingQuote("istanbul", product.priceTry);
  const needsWaitlist = product.status === "PREORDER" || product.stock <= 0;

  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-5 pb-20 pt-28 md:grid-cols-2 md:px-8">
      <div className="relative aspect-[4/5] overflow-hidden bg-ink-3">
        <Image
          src={product.imageUrl}
          alt={product.name}
          fill
          priority
          className="object-cover"
          sizes="(max-width:768px) 100vw, 50vw"
        />
      </div>

      <div className="flex flex-col">
        <p className="text-xs uppercase tracking-[0.2em] text-mute">{product.category}</p>
        <h1 className="mt-2 font-[family-name:var(--font-syne)] text-4xl md:text-5xl">{product.name}</h1>
        <div className="mt-4 flex items-baseline gap-3">
          <p className="text-2xl">{formatTry(product.priceTry)}</p>
          {product.compareAtTry && (
            <p className="text-bone-dim line-through">{formatTry(product.compareAtTry)}</p>
          )}
        </div>

        <p className="mt-6 text-bone-dim leading-relaxed">{product.longDescription || product.description}</p>

        <div className="mt-6">
          <LivePresence productId={product.id} />
        </div>

        <div className="mt-8 space-y-4">
          {!needsWaitlist && <AddToCartButton product={product} />}
          {needsWaitlist && (
            <>
              {product.status === "PREORDER" && (
                <p className="text-signal">Ön sipariş · {product.preorderEta || "yakında"}</p>
              )}
              <WaitlistForm productId={product.id} eta={product.preorderEta} />
            </>
          )}
        </div>

        <div className="mt-10">
          <CostBreakdown
            subtotalTry={product.priceTry}
            shippingTry={quote.feeTry}
            shippingFree={quote.free}
          />
          <p className="mt-3 text-xs text-mute">
            Örnek kırılım (İstanbul). Checkout’ta şehrine göre kargo güncellenir · tahmini{" "}
            {quote.daysMin}–{quote.daysMax} iş günü.
          </p>
        </div>
      </div>
    </div>
  );
}
