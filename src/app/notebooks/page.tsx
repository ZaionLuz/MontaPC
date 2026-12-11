import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import {
  NOTEBOOK_USE_IDS,
  NOTEBOOK_USES,
  notebookFit,
  upgradeNotes,
  type FitLevel,
} from "@/domain/notebooks";
import { specSummary, type NotebookSpecs } from "@/domain/parts";
import { atStore, bestOffer, formatBRL, pixOf } from "@/domain/pricing";
import { cn } from "@/lib/utils";
import { getNotebooks } from "@/server/catalog/queries";

export const metadata: Metadata = {
  title: "Notebooks",
  description:
    "Compare notebooks pelo uso: jogos, edição, estudo ou para levar. Preço no PIX das principais lojas.",
};

const querySchema = z.object({
  uso: z.enum(NOTEBOOK_USE_IDS as [string, ...string[]]).catch("estudo"),
  ate: z.coerce.number().int().min(500).max(50000).optional().catch(undefined),
});

const FIT: Record<FitLevel, { label: string; tone: "ok" | "warn" | "error"; rail: string }> = {
  ok: { label: "Atende bem", tone: "ok", rail: "bg-ok" },
  warn: { label: "Atende com ressalvas", tone: "warn", rail: "bg-warn" },
  error: { label: "Não recomendado", tone: "error", rail: "bg-error" },
};
const ORDER: Record<FitLevel, number> = { ok: 0, warn: 1, error: 2 };

async function List({ searchParams }: { searchParams: PageProps<"/notebooks">["searchParams"] }) {
  const q = querySchema.parse(await searchParams);
  const use = q.uso as keyof typeof NOTEBOOK_USES;
  const all = await getNotebooks();
  const rows = all
    .map((n) => {
      const offer = bestOffer(n.offers);
      return {
        n,
        offer,
        price: offer ? pixOf(offer) : null,
        fit: notebookFit(n.specs as NotebookSpecs, use),
      };
    })
    .filter((r) => !q.ate || (r.price !== null && r.price <= q.ate * 100))
    .sort(
      (a, b) =>
        ORDER[a.fit.level] - ORDER[b.fit.level] || (a.price ?? Infinity) - (b.price ?? Infinity),
    );

  return (
    <>
      <form action="/notebooks" className="mb-6 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm">
          Para que vai usar
          <Select name="uso" defaultValue={use} className="w-60">
            {NOTEBOOK_USE_IDS.map((id) => (
              <option key={id} value={id}>
                {NOTEBOOK_USES[id]}
              </option>
            ))}
          </Select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Até (R$)
          <Input
            name="ate"
            type="number"
            min={500}
            step={100}
            defaultValue={q.ate}
            placeholder="Sem limite"
            className="w-36"
          />
        </label>
        <Button type="submit">Filtrar</Button>
      </form>
      {rows.length === 0 ? (
        <p className="text-muted">Nenhum notebook nesse preço. Tente subir o valor.</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {rows.map(({ n, offer, price, fit }) => (
            <li
              key={n.slug}
              data-testid="notebook"
              className="border-line bg-surface relative overflow-hidden rounded-lg border p-5 pl-6"
            >
              <span
                aria-hidden
                className={cn("absolute inset-y-0 left-0 w-1.5", FIT[fit.level].rail)}
              />
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">
                    <Link href={`/peca/${n.slug}`} className="hover:underline">
                      {n.brand} {n.model}
                    </Link>
                  </h2>
                  <p className="text-muted text-sm">{specSummary(n).join(", ")}</p>
                </div>
                <div className="sm:text-right">
                  {price !== null && offer ? (
                    <>
                      <p className="wide num text-2xl font-bold">{formatBRL(price)}</p>
                      <p className="text-muted text-xs">no PIX {atStore(offer.storeName)}</p>
                    </>
                  ) : (
                    <p className="text-muted text-sm">Sem oferta agora</p>
                  )}
                </div>
              </div>
              <div className="mt-3">
                <Badge tone={FIT[fit.level].tone}>{FIT[fit.level].label}</Badge>
                <ul className="mt-2 grid gap-1 text-sm">
                  {fit.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
                <p className="text-muted mt-2 text-xs">
                  {upgradeNotes(n.specs as NotebookSpecs).join(" ")}
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/peca/${n.slug}`}>Ver ofertas e histórico</Link>
                </Button>
                {offer && (
                  <Button asChild size="sm">
                    <a
                      href={`/ir/${offer.id}?de=notebooks`}
                      target="_blank"
                      rel="sponsored nofollow noopener"
                    >
                      Ir para a loja
                    </a>
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function NotebooksPage({ searchParams }: PageProps<"/notebooks">) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <h1 className="wide mb-2 text-3xl font-bold">Notebooks</h1>
      <p className="text-muted mb-6 max-w-2xl">
        Diga o uso e o quanto quer gastar. Mostramos primeiro os que atendem bem, com o motivo de
        cada aviso e o que dá para fazer de upgrade depois.
      </p>
      <Suspense fallback={<p className="text-muted">Carregando…</p>}>
        <List searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
