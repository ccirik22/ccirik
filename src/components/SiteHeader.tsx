"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cartCount, readCart } from "@/lib/cart";

export function SiteHeader() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const sync = () => setCount(cartCount(readCart()));
    sync();
    window.addEventListener("ccirik-cart", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("ccirik-cart", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return (
    <header className="absolute inset-x-0 top-0 z-40">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 md:px-8">
        <Link href="/" className="font-[family-name:var(--font-syne)] text-xl tracking-[0.18em] md:text-2xl">
          CCIRIK
        </Link>
        <nav className="flex items-center gap-6 text-sm text-bone-dim">
          <Link href="/#koleksiyon" className="transition hover:text-signal">
            Koleksiyon
          </Link>
          <Link href="/cart" className="transition hover:text-signal">
            Sepet{count > 0 ? ` (${count})` : ""}
          </Link>
        </nav>
      </div>
    </header>
  );
}
