"use client";

import { useEffect, useState } from "react";
import { getOrCreateSessionId } from "@/lib/cart";

export function LivePresence({ productId }: { productId: string }) {
  const [viewers, setViewers] = useState(0);
  const [cartAdds, setCartAdds] = useState(0);

  useEffect(() => {
    const sid = getOrCreateSessionId();

    fetch("/api/presence", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, sessionId: sid, action: "view" }),
    })
      .then((r) => r.json())
      .then((d) => {
        setViewers(d.viewers ?? 0);
        setCartAdds(d.cartAdds ?? 0);
      })
      .catch(() => {});

    const t = setInterval(() => {
      fetch(`/api/presence?productId=${productId}`)
        .then((r) => r.json())
        .then((d) => {
          setViewers(d.viewers ?? 0);
          setCartAdds(d.cartAdds ?? 0);
        })
        .catch(() => {});
    }, 8000);

    return () => clearInterval(t);
  }, [productId]);

  if (viewers < 1 && cartAdds < 1) return null;

  return (
    <div className="flex flex-wrap gap-4 text-sm text-bone-dim">
      {viewers > 0 && (
        <span className="inline-flex items-center gap-2">
          <span className="live-dot inline-block h-2 w-2 rounded-full bg-signal" />
          Şu an {viewers} kişi bakıyor
        </span>
      )}
      {cartAdds > 0 && <span>Son 15 dk: {cartAdds} sepete eklendi</span>}
    </div>
  );
}
