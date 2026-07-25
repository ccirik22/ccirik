import { format } from "date-fns";
import { tr } from "date-fns/locale";
import type { OrderEvent } from "@prisma/client";

const STEPS = [
  { type: "created", title: "Sipariş oluşturuldu" },
  { type: "paid", title: "Ödeme alındı" },
  { type: "preparing", title: "Hazırlanıyor" },
  { type: "shipped", title: "Kargoda" },
  { type: "delivered", title: "Teslim edildi" },
];

export function OrderTimeline({
  events,
  status,
}: {
  events: OrderEvent[];
  status: string;
}) {
  const isRefunded = status === "REFUNDED" || status === "CANCELLED";
  const isPartial = status === "PARTIALLY_REFUNDED";
  const refundEvents = events.filter((e) => e.type === "refund" || e.type === "cancelled");

  const happened = new Set(events.map((e) => e.type));
  if (status === "PAID" || status === "PREPARING" || status === "SHIPPED" || status === "DELIVERED" || isPartial || isRefunded) {
    happened.add("paid");
  }
  if (status === "PREPARING" || status === "SHIPPED" || status === "DELIVERED") happened.add("preparing");
  if (status === "SHIPPED" || status === "DELIVERED") happened.add("shipped");
  if (status === "DELIVERED") happened.add("delivered");

  const visibleSteps = isRefunded
    ? STEPS.filter((s) => ["created", "paid"].includes(s.type) || happened.has(s.type))
    : STEPS;

  return (
    <ol className="space-y-4">
      {visibleSteps.map((step) => {
        const ev = events.find((e) => e.type === step.type);
        const done = happened.has(step.type) || !!ev;
        return (
          <li key={step.type} className="flex gap-4">
            <div className="flex flex-col items-center">
              <span
                className={`mt-1 h-3 w-3 rounded-full ${done ? "bg-signal" : "border border-mute"}`}
              />
              <span className="mt-1 w-px flex-1 bg-line" />
            </div>
            <div className="pb-4">
              <p className={done ? "text-bone" : "text-mute"}>{ev?.title || step.title}</p>
              {ev?.detail && <p className="mt-1 text-sm text-bone-dim">{ev.detail}</p>}
              {ev && (
                <p className="mt-1 text-xs text-mute">
                  {format(ev.createdAt, "d MMMM yyyy · HH:mm", { locale: tr })}
                </p>
              )}
            </div>
          </li>
        );
      })}

      {refundEvents.map((ev) => (
        <li key={ev.id} className="flex gap-4">
          <div className="flex flex-col items-center">
            <span className="mt-1 h-3 w-3 rounded-full bg-danger" />
          </div>
          <div className="pb-4">
            <p className="text-danger">{ev.title}</p>
            {ev.detail && <p className="mt-1 text-sm text-bone-dim">{ev.detail}</p>}
            <p className="mt-1 text-xs text-mute">
              {format(ev.createdAt, "d MMMM yyyy · HH:mm", { locale: tr })}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
