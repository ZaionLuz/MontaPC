import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AlertForm } from "@/components/part/alert-form";
import { PriceChart } from "@/components/part/price-chart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PART_TYPE_LABEL, specRows, specSummary } from "@/domain/parts";
import { formatBRL, isStale, pixOf } from "@/domain/pricing";
import { getPartBySlug } from "@/server/catalog/queries";
import { getPriceHistory, getUsedOffers } from "@/server/part-page";

export async function generateMetadata({ params }: PageProps<"/peca/[slug]">): Promise<Metadata> {
  const part = await getPartBySlug((await params).slug);
  if (!part) return { title: "Peça não encontrada" };
  const name = `${part.brand} ${part.model}`;
  const prices = part.offers.filter((o) => o.inStock).map(pixOf);
  const from = prices.length ? ` a partir de ${formatBRL(Math.min(...prices))} no PIX` : "";
  return {
    title: `${name}: preço e onde comprar`,
    description: `${name}${from}. Compare lojas, veja o histórico de preço e crie um alerta.`,
    alternates: { canonical: `/peca/${part.slug}` },
  };
}

const dateFmt = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" });

async function History({ partId }: { partId: string }) {
  await io();
  // o dia corrente como chave do cache: muda uma vez por dia
  const today = new Date().toISOString().slice(0, 10);
  const data = await getPriceHistory(partId, `${today}T23:59:59Z`);
  return <PriceChart data={data} />;
}

async function Part({ params }: { params: PageProps<"/peca/[slug]">["params"] }) {
  const { slug } = await params;
  const part = await getPartBySlug(slug);
  if (!part) notFound();
  await io(); // selo de preço desatualizado depende do relógio
  const used = await getUsedOffers(part.id);
  const name = `${part.brand} ${part.model}`;
  const offers = [...part.offers].sort(
    (a, b) => Number(b.inStock) - Number(a.inStock) || pixOf(a) - pixOf(b),
  );
  const inStock = offers.filter((o) => o.inStock);
  const best = inStock[0];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    brand: { "@type": "Brand", name: part.brand },
    ...(part.mpn ? { mpn: part.mpn } : {}),
    ...(part.ean ? { gtin13: part.ean } : {}),
    ...(inStock.length
      ? {
          offers: {
            "@type": "AggregateOffer",
            priceCurrency: "BRL",
            lowPrice: (Math.min(...inStock.map(pixOf)) / 100).toFixed(2),
            highPrice: (Math.max(...inStock.map((o) => o.priceCents)) / 100).toFixed(2),
            offerCount: inStock.length,
          },
        }
      : {}),
  };

  return (
    <article className="grid gap-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <header>
        <p className="text-muted text-sm">
          <Link
            href={part.type === "NOTEBOOK" ? "/notebooks" : "/montar"}
            className="hover:underline"
          >
            {PART_TYPE_LABEL[part.type]}
          </Link>
        </p>
        <h1 className="wide text-3xl font-bold">{name}</h1>
        <p className="text-muted">{specSummary(part).join(", ")}</p>
        {best && (
          <p className="mt-3">
            <span className="wide num text-3xl font-bold">{formatBRL(pixOf(best))}</span>{" "}
            <span className="text-muted text-sm">menor preço no PIX agora</span>
          </p>
        )}
      </header>

      <section className="grid gap-3" aria-labelledby="ofertas">
        <h2 id="ofertas" className="wide text-xl font-bold">
          Ofertas
        </h2>
        {offers.length === 0 ? (
          <p className="text-muted">Nenhuma loja com esta peça agora.</p>
        ) : (
          <ul className="border-line divide-line divide-y rounded-lg border">
            {offers.map((o) => (
              <li
                key={o.id}
                data-testid="offer"
                className="flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div>
                  <p className="font-medium">{o.storeName}</p>
                  <p className="text-muted num text-sm">
                    {o.pixPriceCents ? `${formatBRL(o.priceCents)} no cartão` : "Preço único"}
                    {o.installments
                      ? `, até ${o.installments}x de ${formatBRL(o.installmentCents ?? 0)}`
                      : ""}
                  </p>
                  <p className="mt-1 flex gap-1">
                    {!o.inStock && <Badge tone="error">Sem estoque</Badge>}
                    {isStale(o.checkedAt) && (
                      <Badge tone="warn">Preço de {dateFmt.format(new Date(o.checkedAt))}</Badge>
                    )}
                    {o.source === "DEMO" && <Badge tone="neutral">Demo</Badge>}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="wide num text-xl font-bold">{formatBRL(pixOf(o))}</span>
                  <Button asChild size="sm" variant={o === best ? "default" : "outline"}>
                    <a
                      href={`/ir/${o.id}?de=peca`}
                      target="_blank"
                      rel="sponsored nofollow noopener"
                    >
                      Ir para a loja
                    </a>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="text-muted text-xs">
          Links de loja podem ser de afiliado.{" "}
          <Link href="/transparencia" className="underline">
            Como ganhamos dinheiro
          </Link>
        </p>
      </section>

      <section className="grid gap-3" aria-labelledby="historico">
        <h2 id="historico" className="wide text-xl font-bold">
          Histórico de preço
        </h2>
        <Suspense fallback={<div className="bg-surface h-56 animate-pulse rounded-lg" />}>
          <History partId={part.id} />
        </Suspense>
      </section>

      <section
        className="border-line bg-surface grid gap-3 rounded-lg border p-5"
        aria-labelledby="alerta"
      >
        <h2 id="alerta" className="wide text-xl font-bold">
          Avise quando baixar
        </h2>
        <AlertForm
          partSlug={part.slug}
          suggestedReais={best ? Math.floor((pixOf(best) * 0.9) / 10000) * 100 : undefined}
        />
      </section>

      {used.length > 0 && (
        <section className="grid gap-3" aria-labelledby="usados">
          <h2 id="usados" className="wide text-xl font-bold">
            Usados
          </h2>
          <p className="text-muted text-sm">
            Anúncios de terceiros conferidos à mão pela nossa equipe. Negocie direto com o vendedor
            e teste antes de pagar; não intermediamos a venda.
          </p>
          <ul className="grid gap-2">
            {used.map((u) => (
              <li
                key={u.id}
                data-testid="used-offer"
                className="border-line flex flex-wrap items-center justify-between gap-3 rounded-md border p-3"
              >
                <div>
                  <p className="font-medium">
                    {u.platform}
                    {u.city ? `, ${u.city}` : ""}
                  </p>
                  <p className="text-muted text-sm">
                    {u.note ? `${u.note}. ` : ""}Conferido em {dateFmt.format(u.createdAt)}.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="num font-bold">{formatBRL(u.priceCents)}</span>
                  <a
                    href={u.url}
                    target="_blank"
                    rel="nofollow noopener noreferrer"
                    className="text-accent text-sm underline"
                  >
                    Ver anúncio
                  </a>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="grid gap-3" aria-labelledby="specs">
        <h2 id="specs" className="wide text-xl font-bold">
          Especificações
        </h2>
        <dl className="border-line divide-line divide-y rounded-lg border text-sm">
          {specRows(part.specs as Record<string, unknown>).map((r) => (
            <div key={r.label} className="grid grid-cols-[minmax(8rem,14rem)_1fr] gap-3 p-3">
              <dt className="text-muted">{r.label}</dt>
              <dd>{r.value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </article>
  );
}

export default function PartPage({ params }: PageProps<"/peca/[slug]">) {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8">
      <Suspense fallback={<p className="text-muted">Carregando…</p>}>
        <Part params={params} />
      </Suspense>
    </div>
  );
}
