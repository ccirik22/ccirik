import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-ink-2">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-12 md:flex-row md:items-end md:justify-between md:px-8">
        <div>
          <p className="font-[family-name:var(--font-syne)] text-2xl tracking-[0.18em]">CCIRIK</p>
          <p className="mt-2 max-w-sm text-sm text-bone-dim">
            Her siparişin hikayesi görünür. Ödeme, hazırlık, kargo — adım adım.
          </p>
        </div>
        <div className="flex gap-6 text-sm text-mute">
          <Link href="/#koleksiyon" className="hover:text-signal">
            Ürünler
          </Link>
          <Link href="/siparis-sorgula" className="hover:text-signal">
            Sipariş takip
          </Link>
          <Link href="/admin" className="hover:text-signal">
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}
