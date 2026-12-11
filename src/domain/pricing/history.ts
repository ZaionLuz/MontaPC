export interface HistoryPoint {
  capturedAt: Date;
  priceCents: number;
  pixPriceCents: number | null;
  inStock: boolean;
}

export interface DailyLow {
  /** AAAA-MM-DD (UTC-3). */
  day: string;
  cents: number;
}

const dayKey = (d: Date) => new Date(d.getTime() - 3 * 3600_000).toISOString().slice(0, 10);

/**
 * Menor preço à vista por dia, juntando todas as lojas. Cada oferta mantém o último preço
 * conhecido até mudar (o histórico só grava mudanças), e sem estoque não conta.
 */
export function dailyLowest(byOffer: HistoryPoint[][], from: Date, to: Date): DailyLow[] {
  const days: string[] = [];
  for (let t = from.getTime(); t <= to.getTime(); t += 86_400_000) days.push(dayKey(new Date(t)));
  const unique = [...new Set(days)];
  const out: DailyLow[] = [];
  for (const day of unique) {
    let low: number | null = null;
    for (const points of byOffer) {
      // último registro até o fim do dia, ou qualquer registro do próprio dia
      let state: HistoryPoint | undefined;
      let dayMin: number | null = null;
      for (const p of points) {
        const k = dayKey(p.capturedAt);
        if (k > day) break;
        state = p;
        if (k === day && p.inStock) {
          const c = p.pixPriceCents ?? p.priceCents;
          dayMin = dayMin === null ? c : Math.min(dayMin, c);
        }
      }
      const c = dayMin ?? (state?.inStock ? (state.pixPriceCents ?? state.priceCents) : null);
      if (c !== null) low = low === null ? c : Math.min(low, c);
    }
    if (low !== null) out.push({ day, cents: low });
  }
  return out;
}
