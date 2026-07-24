"use client";

import { useState } from "react";
import { addToCart, getOrCreateSessionId } from "@/lib/cart";
import type { Product } from "@prisma/client";

export function AddToCartButton({ product }: { product: Product }) {
  const [added, setAdded] = useState(false);
  const preorder = product.status === "PREORDER" || product.stock <= 0;

  if (preorder && product.status === "PREORDER") {
    return null;
  }

  if (product.stock <= 0) {
    return (
      <p className="text-sm text-danger">Stokta yok — bekleme listesine katıl.</p>
    );
  }

  return (
    <button
      type="button"
      className="btn btn-signal w-full md:w-auto"
      onClick={() => {
        addToCart({
          productId: product.id,
          slug: product.slug,
          name: product.name,
          priceTry: product.priceTry,
          imageUrl: product.imageUrl,
          status: product.status,
        });
        setAdded(true);
        fetch("/api/presence", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productId: product.id,
            sessionId: getOrCreateSessionId(),
            action: "cart",
          }),
        }).catch(() => {});
        setTimeout(() => setAdded(false), 1800);
      }}
    >
      {added ? "Eklendi" : "Sepete ekle"}
    </button>
  );
}
