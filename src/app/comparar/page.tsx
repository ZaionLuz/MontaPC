import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { CATEGORIES } from "@/components/builder/categories";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  extractBuildCode,
  selectionItems,
  toBuildParts,
  type BuildSelection,
} from "@/domain/build";
import { checkBuild, estimatePower } from "@/domain/compat";
import type { CatalogPart } from "@/domain/parts";
import { bestOffer, formatBRL, totals } from "@/domain/pricing";
import { cn } from "@/lib/utils";
import { getSavedBuild, type SavedBuild } from "@/server/builds";
import { getBuilderCatalog, type CatalogItem } from "@/server/catalog/queries";

export const metadata: Metadata = { title: "Comparar builds" };

function summarize(b: SavedBuild, bySlug: Map<string, CatalogItem>) {
  const parts = toBuildParts(b.selection, bySlug as Map<string, CatalogPart>);
  const lines = selectionItems(b.selection).map((i) => ({
    quantity: i.quantity,
    offer: bySlug.get(i.slug) ? bestOffer(bySlug.get(i.slug)!.offers) : null,
  }));
  return { build: b, check: checkBuild(parts), power: estimatePower(parts), totals: totals(lines) };
}

function namesFor(
  sel: BuildSelection,
  slot: (typeof CATEGORIES)[number]["slot"],
  bySlug: Map<string, CatalogItem>,
) {
  const entries =
    slot === "ram" || slot === "storage"
      ? sel[slot]
      : sel[slot]
        ? [{ slug: sel[slot]!, quantity: 1 }]
        : [];
  return entries.map((e) => {
    const p = bySlug.get(e.slug);
    return p ? `${e.quantity > 1 ? `${e.quantity}× ` : ""}${p.brand} ${p.model}` : e.slug;
  });
}

const STATUS = {
  error: { text: "Incompatível", cls: "text-error" },
  warning: { text: "Com avisos", cls: "text-warn" },
  ok: { text: "Compatível", cls: "text-ok" },
};

async function Comparison({
  searchParams,
}: {
  searchParams: PageProps<"/comparar">["searchParams"];
}) {
  const sp = await searchParams;
  await io();
  const rawA = typeof sp.a === "string" ? sp.a : "";
  const rawB = typeof sp.b === "string" ? sp.b : "";
  const [codeA, codeB] = [extractBuildCode(rawA), extractBuildCode(rawB)];
  const [a, b, items] = await Promise.all([
    codeA ? getSavedBuild(codeA) : null,
    codeB ? getSavedBuild(codeB) : null,
    getBuilderCatalog(),
  ]);

  const form = (
    <form className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end" action="/comparar">
      <label className="flex flex-col gap-1 text-sm">
        Build A (link ou código)
        <Input name="a" defaultValue={rawA} placeholder="montapc.com.br/b/…" required />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Build B (link ou código)
        <Input name="b" defaultValue={rawB} placeholder="montapc.com.br/b/…" required />
      </label>
      <Button type="submit">Comparar</Button>
    </form>
  );

  if (!a || !b) {
    return (
      <>
        {form}
        {(rawA || rawB) && (
          <p className="text-error mt-4 text-sm">
            {!a && rawA ? "Não encontramos a build A. " : ""}
            {!b && rawB ? "Não encontramos a build B. " : ""}
            Confira o link ou o código de 8 letras.
          </p>
        )}
      </>
    );
  }

  const bySlug = new Map(items.map((i) => [i.slug, i]));
  const [sa, sb] = [summarize(a, bySlug), summarize(b, bySlug)];
  const diff = sb.totals.pixCents - sa.totals.pixCents;

  return (
    <>
      {form}
      <div className="mt-8 overflow-x-auto">
        <table className="w-full min-w-[640px] border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              <th className="border-line text-muted w-40 border-b p-3 text-left font-normal" />
              {[sa, sb].map((s, i) => (
                <th key={i} className="border-line border-b p-3 text-left align-bottom">
                  <Link
                    href={`/b/${s.build.code}`}
                    className="wide hover:text-accent text-base font-bold"
                  >
                    {s.build.name}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CATEGORIES.map((c) => {
              const na = namesFor(a.selection, c.slot, bySlug);
              const nb = namesFor(b.selection, c.slot, bySlug);
              const same = na.join() === nb.join();
              return (
                <tr key={c.slot}>
                  <th className="border-line text-muted border-b p-3 text-left font-normal">
                    {c.label}
                  </th>
                  {[na, nb].map((names, i) => (
                    <td key={i} className={cn("border-line border-b p-3", !same && "font-medium")}>
                      {names.length ? (
                        names.map((n) => <div key={n}>{n}</div>)
                      ) : (
                        <span className="text-muted">Nenhum</span>
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
            <tr>
              <th className="border-line text-muted border-b p-3 text-left font-normal">
                Compatibilidade
              </th>
              {[sa, sb].map((s, i) => (
                <td
                  key={i}
                  className={cn(
                    "border-line border-b p-3 font-semibold",
                    STATUS[s.check.status].cls,
                  )}
                >
                  {STATUS[s.check.status].text}
                </td>
              ))}
            </tr>
            <tr>
              <th className="border-line text-muted border-b p-3 text-left font-normal">Consumo</th>
              {[sa, sb].map((s, i) => (
                <td key={i} className="num border-line border-b p-3">
                  {s.power.loadW} W
                </td>
              ))}
            </tr>
            <tr>
              <th className="text-muted p-3 text-left font-normal">Total no PIX</th>
              {[sa, sb].map((s, i) => (
                <td key={i} className="wide num p-3 text-xl font-bold">
                  {formatBRL(s.totals.pixCents)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-muted mt-4">
        {diff === 0
          ? "As duas custam o mesmo no PIX hoje."
          : `A build ${diff > 0 ? "B" : "A"} custa ${formatBRL(Math.abs(diff))} a mais no PIX hoje.`}
      </p>
    </>
  );
}

export default function CompararPage({ searchParams }: PageProps<"/comparar">) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pt-6 pb-10">
      <h1 className="wide mb-6 text-2xl font-bold sm:text-3xl">Comparar builds</h1>
      <Suspense fallback={<div className="h-40" />}>
        <Comparison searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
