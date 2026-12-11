import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BudgetForm } from "@/components/home/budget-form";
import { Button } from "@/components/ui/button";
import { encodeSelection } from "@/domain/build";
import { formatBRL } from "@/domain/pricing";
import { suggestBuilds, USE_IDS, USES, type UseId } from "@/domain/suggest";
import { z } from "@/domain/zod";
import { getBuilderCatalog } from "@/server/catalog/queries";

export const metadata: Metadata = {
  title: "Sugestões por orçamento",
  description: "Diga quanto quer gastar e para que vai usar: receba builds prontas e compatíveis.",
};

const querySchema = z.object({
  orcamento: z.coerce.number().int().min(500).max(100000),
  uso: z.enum(USE_IDS),
});

async function Results({ searchParams }: { searchParams: PageProps<"/simples">["searchParams"] }) {
  const sp = await searchParams;
  const parsed = querySchema.safeParse({ orcamento: sp.orcamento, uso: sp.uso });
  if (!parsed.success) {
    return sp.orcamento ? (
      <p className="text-error">Informe um orçamento entre R$ 500 e R$ 100.000.</p>
    ) : null;
  }
  const { orcamento, uso } = parsed.data;
  const items = await getBuilderCatalog();
  const result = suggestBuilds({ budgetCents: orcamento * 100, use: uso as UseId }, items);
  const useLabel = USES.find((u) => u.id === uso)!.label;

  if (!result.ok) {
    return (
      <div className="border-line bg-surface max-w-xl rounded-[var(--radius)] border p-5">
        <p className="font-semibold">{result.reason}</p>
        {result.cheapestCents && (
          <p className="text-muted mt-2">
            Hoje, o PC mais barato para {useLabel} sai por{" "}
            <span className="num text-foreground">{formatBRL(result.cheapestCents)}</span> no PIX.
          </p>
        )}
      </div>
    );
  }

  return (
    <>
      <p className="text-muted mb-5">
        Para {useLabel} com até{" "}
        <span className="num">{formatBRL(orcamento * 100, { short: true })}</span>, com os preços de
        agora:
      </p>
      <div className="grid gap-4 lg:grid-cols-3">
        {result.suggestions.map((s) => (
          <article
            key={s.id}
            className="border-line bg-surface flex flex-col rounded-[var(--radius)] border p-5"
            data-testid="suggestion"
          >
            <h2 className="wide text-xl font-bold">{s.label}</h2>
            <p className="text-muted mt-1 text-sm">{s.description}</p>
            <p className="wide num mt-4 text-3xl font-bold">{formatBRL(s.totalPixCents)}</p>
            <p className="text-muted text-sm">no PIX</p>
            <ul className="border-line mt-4 flex flex-col gap-2 border-t pt-4 text-sm">
              {s.parts.map((p) => (
                <li key={`${p.label}-${p.slug}`} className="flex justify-between gap-3">
                  <span>
                    <span className="text-muted block text-xs">{p.label}</span>
                    {p.quantity > 1 ? `${p.quantity}× ` : ""}
                    {p.name}
                  </span>
                  <span className="num text-muted shrink-0">
                    {formatBRL(p.pixCents, { short: true })}
                  </span>
                </li>
              ))}
            </ul>
            {s.notes.length > 0 && (
              <ul className="text-muted mt-4 flex flex-col gap-1 text-sm">
                {s.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            )}
            <div className="mt-auto pt-5">
              <Button asChild className="w-full">
                <Link href={`/montar?s=${encodeURIComponent(encodeSelection(s.selection))}`}>
                  Editar no montador
                </Link>
              </Button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

async function Form({ searchParams }: { searchParams: PageProps<"/simples">["searchParams"] }) {
  const sp = await searchParams;
  const budget = Number(sp.orcamento) || 4000;
  const use = typeof sp.uso === "string" ? sp.uso : "jogos-1080p";
  return <BudgetForm defaultBudget={budget} defaultUse={use} />;
}

export default function SimplesPage({ searchParams }: PageProps<"/simples">) {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 pt-8 pb-10">
      <h1 className="wide text-3xl font-bold sm:text-4xl">Quanto você quer gastar?</h1>
      <p className="text-muted mt-2 mb-6 max-w-xl">
        Montamos 2 ou 3 opções compatíveis com o preço de hoje. Depois, dá para trocar qualquer peça
        no montador.
      </p>
      <Suspense fallback={<div className="h-12" />}>
        <Form searchParams={searchParams} />
      </Suspense>
      <div className="mt-10">
        <Suspense fallback={<p className="text-muted">Montando as sugestões…</p>}>
          <Results searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
