import type { PowerEstimate } from "@/domain/compat";
import { cn } from "@/lib/utils";

/**
 * Medidor de carga da fonte: barra segmentada como um medidor de bancada.
 * Mostra o consumo estimado contra a potência da fonte escolhida (ou a recomendada).
 */
export function PowerGauge({ power, psuWatts }: { power: PowerEstimate; psuWatts?: number }) {
  const capacity = psuWatts ?? power.recommendedPsuW;
  const ratio = capacity > 0 ? power.loadW / capacity : 0;
  const segments = 24;
  const lit = Math.min(segments, Math.round(ratio * segments));
  const tone = ratio > 1 ? "bg-error" : ratio > 1 / 1.2 ? "bg-warn" : "bg-ok";
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-muted text-sm">Consumo estimado</p>
        <p className="num text-sm">
          <span className="text-foreground text-lg font-semibold">{power.loadW} W</span>
          {psuWatts ? ` de ${psuWatts} W` : ""}
        </p>
      </div>
      <div
        className="mt-2 grid gap-[3px]"
        style={{ gridTemplateColumns: `repeat(${segments}, minmax(0, 1fr))` }}
        role="meter"
        aria-valuemin={0}
        aria-valuemax={capacity}
        aria-valuenow={power.loadW}
        aria-label="Consumo estimado em relação à fonte"
      >
        {Array.from({ length: segments }, (_, i) => (
          <span key={i} className={cn("h-3 rounded-[2px]", i < lit ? tone : "bg-surface-2")} />
        ))}
      </div>
      <p className="text-muted mt-2 text-xs">
        Fonte recomendada: <span className="num">{power.recommendedPsuW} W</span> ou mais.
      </p>
    </div>
  );
}
