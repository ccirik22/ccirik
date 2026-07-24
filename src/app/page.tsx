import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { CollectionBrowser } from "@/components/CollectionBrowser";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const products = await prisma.product.findMany({
    where: { status: { not: "ARCHIVED" } },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  const hero = products.find((p) => p.slug === "nord-wool-throw") || products[0];

  return (
    <>
      <section className="grain relative min-h-[100svh] overflow-hidden">
        {hero && (
          <div className="absolute inset-0">
            <Image
              src={hero.imageUrl}
              alt=""
              fill
              priority
              className="hero-pan object-cover opacity-55"
              sizes="100vw"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-ink/30" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_20%,rgba(212,243,74,0.12),transparent_45%)]" />
          </div>
        )}

        <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-7xl flex-col justify-end px-5 pb-16 pt-28 md:px-8 md:pb-24">
          <p className="rise font-[family-name:var(--font-syne)] text-5xl tracking-[0.2em] md:text-7xl lg:text-8xl">
            CCIRIK
          </p>
          <h1 className="rise rise-delay-1 mt-4 max-w-xl font-[family-name:var(--font-syne)] text-2xl leading-snug text-bone md:text-3xl">
            Her siparişin hikayesi görünür.
          </h1>
          <p className="rise rise-delay-2 mt-4 max-w-md text-bone-dim">
            Ödeme, hazırlık, kargo — her adım takipte. Şeffaf maliyet, gerçek stok, gizli sürpriz yok.
          </p>
          <div className="rise rise-delay-3 mt-8 flex flex-wrap gap-3">
            <Link href="/#koleksiyon" className="btn btn-signal">
              Koleksiyona bak
            </Link>
            <Link href="/siparis-sorgula" className="btn btn-ghost">
              Sipariş takip
            </Link>
          </div>
        </div>
      </section>

      <section id="koleksiyon" className="mx-auto max-w-7xl px-5 py-20 md:px-8">
        <CollectionBrowser products={products} />
      </section>
    </>
  );
}
