import type { DailyLow } from "@/domain/pricing";
import { formatBRL } from "@/domain/pricing";

const W = 640;
const H = 220;
const PAD = { top: 16, right: 92, bottom: 28, left: 12 };

const dayLabel = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

/** Menor preço por dia: uma série, linha fina, rótulo direto no fim, tooltip por ponto e tabela. */
export function PriceChart({ data }: { data: DailyLow[] }) {
  if (data.length < 2) {
    return <p className="text-muted text-sm">Ainda não há histórico suficiente para o gráfico.</p>;
  }
  const values = data.map((d) => d.cents);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(1, max - min);
  const lo = min - span * 0.15;
  const hi = max + span * 0.15;
  const x = (i: number) => PAD.left + (i / (data.length - 1)) * (W - PAD.left - PAD.right);
  const y = (c: number) => PAD.top + (1 - (c - lo) / (hi - lo)) * (H - PAD.top - PAD.bottom);
  const path = data
    .map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d.cents).toFixed(1)}`)
    .join("");
  const last = data.at(-1)!;
  const step = Math.max(1, Math.floor(data.length / 6));

  return (
    <figure className="grid gap-2">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Menor preço por dia: de ${formatBRL(data[0]!.cents)} a ${formatBRL(last.cents)}; mínimo ${formatBRL(min)}.`}
      >
        {[min, max].map((v) => (
          <g key={v}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y(v)}
              y2={y(v)}
              className="stroke-line"
              strokeDasharray="2 4"
            />
            <text x={W - PAD.right + 8} y={y(v) + 4} className="fill-muted text-[11px]">
              {formatBRL(v, { short: true })}
            </text>
          </g>
        ))}
        {data.map((d, i) =>
          (i % step === 0 && data.length - 1 - i >= step / 2) || i === data.length - 1 ? (
            <text
              key={d.day}
              x={x(i)}
              y={H - 8}
              textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"}
              className="fill-muted text-[11px]"
            >
              {dayLabel(d.day)}
            </text>
          ) : null,
        )}
        <path
          d={path}
          fill="none"
          className="stroke-accent"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <circle
          cx={x(data.length - 1)}
          cy={y(last.cents)}
          r={4}
          className="fill-accent stroke-surface"
          strokeWidth={2}
        />
        {data.map((d, i) => (
          <circle
            key={d.day}
            cx={x(i)}
            cy={y(d.cents)}
            r={8}
            fill="transparent"
            className="hover:fill-accent/20"
          >
            <title>{`${dayLabel(d.day)}: ${formatBRL(d.cents)}`}</title>
          </circle>
        ))}
      </svg>
      <figcaption className="text-muted text-xs">
        Menor preço à vista entre as lojas, por dia, nos últimos 90 dias. Hoje:{" "}
        {formatBRL(last.cents)}.
      </figcaption>
      <details className="text-sm">
        <summary className="text-muted cursor-pointer">Ver como tabela</summary>
        <table className="num mt-2 text-sm">
          <tbody>
            {[...data].reverse().map((d) => (
              <tr key={d.day}>
                <td className="pr-6">{dayLabel(d.day)}</td>
                <td>{formatBRL(d.cents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
