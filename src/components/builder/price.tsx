import { Badge } from "@/components/ui/badge";
import { atStore, formatBRL, isStale, pixOf, type OfferSummary } from "@/domain/pricing";

export function StaleBadge() {
  return (
    <Badge tone="warn" title="Preço verificado há mais de 24 horas">
      preço desatualizado
    </Badge>
  );
}

export function DemoBadge() {
  return (
    <Badge tone="accent" title="Preço fictício de demonstração">
      demo
    </Badge>
  );
}

/** Preço da melhor oferta: PIX em destaque, normal e loja embaixo. */
export function OfferPrice({
  offer,
  count,
  now,
}: {
  offer: OfferSummary | null;
  count?: number;
  now: Date;
}) {
  if (!offer) return <p className="text-muted text-sm">Sem estoque</p>;
  return (
    <div className="text-right">
      <p className="num text-base font-semibold">{formatBRL(pixOf(offer))}</p>
      <p className="num text-muted text-xs">{formatBRL(offer.priceCents)} no cartão</p>
      <p className="text-muted text-xs">
        {count && count > 1 ? `melhor de ${count} lojas` : atStore(offer.storeName)}
      </p>
      <div className="mt-1 flex justify-end gap-1">
        {offer.source === "DEMO" && <DemoBadge />}
        {isStale(offer.checkedAt, now) && <StaleBadge />}
      </div>
    </div>
  );
}
