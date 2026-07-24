import { breakdownTaxInclusive } from "@/lib/shipping";
import { formatTry } from "@/lib/money";

export function CostBreakdown({
  subtotalTry,
  shippingTry,
  shippingFree,
}: {
  subtotalTry: number;
  shippingTry: number;
  shippingFree?: boolean;
}) {
  const { netTry, taxTry } = breakdownTaxInclusive(subtotalTry);
  const total = subtotalTry + shippingTry;

  return (
    <div className="space-y-2 border border-line bg-ink-2 p-4 text-sm">
      <p className="text-xs uppercase tracking-wider text-mute">Şeffaf maliyet</p>
      <Row label="Ürün (KDV hariç)" value={formatTry(netTry)} />
      <Row label="KDV (%20)" value={formatTry(taxTry)} />
      <Row
        label="Kargo"
        value={shippingFree || shippingTry === 0 ? "Ücretsiz" : formatTry(shippingTry)}
      />
      <div className="flex justify-between border-t border-line pt-2 font-[family-name:var(--font-syne)] text-base">
        <span>Toplam</span>
        <span>{formatTry(total)}</span>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-bone-dim">
      <span>{label}</span>
      <span className="text-bone">{value}</span>
    </div>
  );
}
