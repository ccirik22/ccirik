export type CartLine = {
  productId: string;
  slug: string;
  name: string;
  priceTry: number;
  imageUrl: string;
  quantity: number;
  status: string;
};

const KEY = "ccirik_cart";

export function readCart(): CartLine[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as CartLine[]) : [];
  } catch {
    return [];
  }
}

export function writeCart(lines: CartLine[]) {
  localStorage.setItem(KEY, JSON.stringify(lines));
  window.dispatchEvent(new Event("ccirik-cart"));
}

export function addToCart(line: Omit<CartLine, "quantity">, qty = 1) {
  const cart = readCart();
  const i = cart.findIndex((c) => c.productId === line.productId);
  if (i >= 0) cart[i].quantity += qty;
  else cart.push({ ...line, quantity: qty });
  writeCart(cart);
  return cart;
}

export function setQty(productId: string, quantity: number) {
  let cart = readCart();
  if (quantity <= 0) cart = cart.filter((c) => c.productId !== productId);
  else {
    const i = cart.findIndex((c) => c.productId === productId);
    if (i >= 0) cart[i].quantity = quantity;
  }
  writeCart(cart);
  return cart;
}

export function cartCount(lines: CartLine[]) {
  return lines.reduce((s, l) => s + l.quantity, 0);
}

export function cartSubtotal(lines: CartLine[]) {
  return lines.reduce((s, l) => s + l.priceTry * l.quantity, 0);
}

export function getOrCreateSessionId(): string {
  const k = "ccirik_sid";
  let id = localStorage.getItem(k);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(k, id);
  }
  return id;
}
