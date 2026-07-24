import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatTry } from "@/lib/money";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { AdminLogoutButton } from "@/components/AdminLogoutButton";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");

  const [orders, products, logs, waitlist] = await Promise.all([
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      include: { items: true },
    }),
    prisma.product.findMany({ orderBy: { name: "asc" } }),
    prisma.paymentLog.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.waitlistEntry.count({ where: { notified: false } }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-5 pb-20 pt-28 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-mute">CCIRIK Admin</p>
          <h1 className="mt-2 font-[family-name:var(--font-syne)] text-4xl">Panel</h1>
          <p className="mt-1 text-sm text-bone-dim">{admin.email}</p>
        </div>
        <AdminLogoutButton />
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        <Stat label="Son siparişler" value={String(orders.length)} />
        <Stat label="Ürün" value={String(products.length)} />
        <Stat label="Bekleme listesi" value={String(waitlist)} />
      </div>

      <section className="mt-14">
        <h2 className="font-[family-name:var(--font-syne)] text-2xl">Siparişler</h2>
        <div className="mt-4 overflow-x-auto border border-line">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-ink-2 text-xs uppercase tracking-wider text-mute">
              <tr>
                <th className="px-4 py-3">No</th>
                <th className="px-4 py-3">Müşteri</th>
                <th className="px-4 py-3">Durum</th>
                <th className="px-4 py-3">Tutar</th>
                <th className="px-4 py-3">Tarih</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-t border-line">
                  <td className="px-4 py-3 font-medium">{o.orderNumber}</td>
                  <td className="px-4 py-3 text-bone-dim">
                    {o.fullName}
                    <br />
                    <span className="text-xs">{o.email}</span>
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill status={o.status} />
                  </td>
                  <td className="px-4 py-3">{formatTry(o.totalTry)}</td>
                  <td className="px-4 py-3 text-bone-dim">
                    {format(o.createdAt, "d MMM HH:mm", { locale: tr })}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/admin/siparis/${o.id}`} className="text-signal hover:underline">
                      Aç
                    </Link>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-mute">
                    Henüz sipariş yok
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-14 grid gap-10 lg:grid-cols-2">
        <div>
          <h2 className="font-[family-name:var(--font-syne)] text-2xl">Stok</h2>
          <ul className="mt-4 divide-y divide-line border border-line">
            {products.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span>
                  {p.name}
                  <span className="ml-2 text-xs text-mute">{p.status}</span>
                </span>
                <span className={p.stock <= 3 ? "text-danger" : "text-bone-dim"}>{p.stock} adet</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="font-[family-name:var(--font-syne)] text-2xl">Ödeme logları</h2>
          <ul className="mt-4 max-h-[420px] overflow-y-auto divide-y divide-line border border-line">
            {logs.map((l) => (
              <li key={l.id} className="px-4 py-3 text-sm">
                <div className="flex justify-between gap-2">
                  <span className={l.success ? "text-ok" : "text-danger"}>{l.eventType}</span>
                  <span className="text-xs text-mute">
                    {format(l.createdAt, "d MMM HH:mm:ss", { locale: tr })}
                  </span>
                </div>
                {l.orderId && (
                  <Link href={`/admin/siparis/${l.orderId}`} className="text-xs text-signal">
                    Siparişe git
                  </Link>
                )}
              </li>
            ))}
            {logs.length === 0 && <li className="px-4 py-8 text-center text-mute">Log yok</li>}
          </ul>
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-line bg-ink-2 p-5">
      <p className="text-xs uppercase tracking-wider text-mute">{label}</p>
      <p className="mt-2 font-[family-name:var(--font-syne)] text-3xl">{value}</p>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const color =
    status === "PREPARING" || status === "PAID"
      ? "text-signal"
      : status === "SHIPPED"
        ? "text-ok"
        : status.includes("REFUND")
          ? "text-danger"
          : "text-bone-dim";
  return <span className={color}>{status}</span>;
}
