import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { createHash, randomBytes, timingSafeEqual } from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

const authSecret = () => new TextEncoder().encode(process.env.AUTH_SECRET!);
const orderSecret = () => new TextEncoder().encode(process.env.ORDER_TOKEN_SECRET!);

export async function createAdminSession(adminId: string) {
  const token = await new SignJWT({ sub: adminId, role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(authSecret());

  const jar = await cookies();
  jar.set("ccirik_admin", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function destroyAdminSession() {
  const jar = await cookies();
  jar.delete("ccirik_admin");
}

export async function getAdminSession() {
  const jar = await cookies();
  const token = jar.get("ccirik_admin")?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, authSecret());
    if (payload.role !== "admin" || typeof payload.sub !== "string") return null;
    const admin = await prisma.adminUser.findUnique({ where: { id: payload.sub } });
    return admin;
  } catch {
    return null;
  }
}

export async function requireAdmin() {
  const admin = await getAdminSession();
  if (!admin) throw new Error("UNAUTHORIZED");
  return admin;
}

export async function verifyAdminPassword(email: string, password: string) {
  const admin = await prisma.adminUser.findUnique({ where: { email } });
  if (!admin) return null;
  const ok = await bcrypt.compare(password, admin.passwordHash);
  return ok ? admin : null;
}

export function generateOrderAccessToken(): string {
  return randomBytes(24).toString("hex");
}

export function generateOrderNumber(): string {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const rand = randomBytes(3).toString("hex").toUpperCase();
  return `CC-${stamp}-${rand}`;
}

/** İmzasız URL token yeterli; ekstra HMAC link için */
export async function signOrderLink(accessToken: string) {
  return new SignJWT({ t: accessToken })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("90d")
    .sign(orderSecret());
}

export async function verifyOrderLink(signed: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(signed, orderSecret());
    return typeof payload.t === "string" ? payload.t : null;
  } catch {
    return null;
  }
}

export function hashSessionId(raw: string): string {
  return createHash("sha256").update(raw).digest("hex").slice(0, 32);
}

export function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}
