import type { SourceSummary } from "@/server/prices/update";
import { cn } from "@/lib/utils";

export function SummaryList({ summaries }: { summaries: SourceSummary[] }) {
  if (!summaries.length) {
    return <p className="text-muted text-sm">Nenhuma fonte configurada.</p>;
  }
  return (
    <ul className="grid gap-2 text-sm" data-testid="update-summary">
      {summaries.map((s) => (
        <li
          key={s.source}
          className={cn(
            "border-line bg-surface-2 rounded-md border-l-4 p-3",
            s.ok ? "border-l-ok" : "border-l-error",
          )}
        >
          <p className="font-semibold">{s.label}</p>
          <p className="num text-muted">
            {s.seen} anúncios, {s.saved} gravados, {s.pending} para revisão, {s.unmatched} sem peça,{" "}
            {s.outOfStock} sem estoque
          </p>
          {s.error && <p className="text-error mt-1">{s.error}</p>}
          {s.logs.length > 1 && (
            <details className="mt-1">
              <summary className="text-muted cursor-pointer">Detalhes</summary>
              <pre className="mt-1 text-xs whitespace-pre-wrap">{s.logs.join("\n")}</pre>
            </details>
          )}
        </li>
      ))}
    </ul>
  );
}
