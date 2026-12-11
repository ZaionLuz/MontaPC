import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ShareList } from "@/components/purchase/share-list";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { decodeSelection, selectionItems } from "@/domain/build";
import { formatBRL, pixOf } from "@/domain/pricing";
import {
  formatCep,
  normalizeCep,
  optimizePurchase,
  purchaseText,
  REGION_LABEL,
  regionOfCep,
  type CartItem,
} from "@/domain/shipping";
import { cn } from "@/lib/utils";
import { getBuilderCatalog } from "@/server/catalog/queries";
import { shippingFor } from "@/server/shipping";

export const metadata: Metadata = {
  title: "Onde comprar",
  description: "As lojas mais baratas para a sua build, com frete até o seu CEP.",
  robots: { index: false },
};

const days = (d: [number, number] | number) =>
  typeof d === "number"
    ? `até ${d} dias úteis`
    : d[0] === d[1]
      ? `${d[0]} dias úteis`
      : `${d[0]} a ${d[1]} dias úteis`;

async function Purchase({ searchParams }: { searchParams: PageProps<"/comprar">["searchParams"] }) {
  const sp = await searchParams;
  const s = typeof sp.s === "string" ? sp.s : "";
  const rawCep = typeof sp.cep === "string" ? sp.cep : "";
  const selection = decodeSelection(s);
  if (!selection || selectionItems(selection).length === 0) {
    return (
      <p className="text-muted">
        Nenhuma peça escolhida.{" "}
        <Link href="/montar" className="text-accent underline">
          Monte seu PC
        </Link>{" "}
        e volte aqui para ver onde comprar.
      </p>
    );
  }

  const catalog = await getBuilderCatalog();
  const bySlug = new Map(catalog.map((p) => [p.slug, p]));
  const items: CartItem[] = [];
  const noOffer: string[] = [];
  const pkgItems: { type: string; quantity: number; priceCents: number }[] = [];
  for (const { slug, quantity } of selectionItems(selection)) {
    const part = bySlug.get(slug);
    if (!part) continue;
    const label = `${part.brand} ${part.model}`;
    const offers = part.offers
      .filter((o) => o.inStock)
      .map((o) => ({
        offerId: o.id,
        storeSlug: o.storeSlug,
        storeName: o.storeName,
        unitCents: pixOf(o),
        unitCardCents: o.priceCents,
        url: `/ir/${o.id}?de=compra`,
      }));
    if (!offers.length) {
      noOffer.push(label);
      continue;
    }
    items.push({ key: slug, label, quantity, offers });
    pkgItems.push({
      type: part.type,
      quantity,
      priceCents: Math.min(...offers.map((o) => o.unitCents)),
    });
  }

  const cep = normalizeCep(rawCep);
  const form = (
    <form action="/comprar" className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="s" value={s} />
      <label className="flex flex-col gap-1 text-sm">
        Seu CEP
        <Input
          name="cep"
          defaultValue={cep ? formatCep(cep) : rawCep}
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="00000-000"
          pattern="\d{5}-?\d{3}"
          required
          className="w-40"
        />
      </label>
      <Button type="submit">Calcular frete</Button>
      {rawCep && !cep && <p className="text-error w-full text-sm">CEP inválido. Use 8 números.</p>}
    </form>
  );

  if (!cep) {
    return (
      <div className="grid gap-4">
        {form}
        <p className="text-muted text-sm">
          Com o CEP, juntamos as peças nas lojas mais baratas já contando o frete.
        </p>
      </div>
    );
  }

  const { quote, notes } = await shippingFor(cep, pkgItems);
  const scenarios = optimizePurchase(items, quote);

  return (
    <div className="grid gap-6">
      {form}
      <p className="text-muted text-sm">
        Entrega em {REGION_LABEL[regionOfCep(cep)]}. Preços à vista no PIX quando a loja oferece. O
        frete é estimado pela política de cada loja e pode mudar no carrinho.
      </p>
      {noOffer.length > 0 && (
        <p className="border-warn bg-warn-soft rounded-md border-l-4 p-3 text-sm">
          Sem oferta em estoque agora: {noOffer.join(", ")}.
        </p>
      )}
      {notes.map((n) => (
        <p key={n} className="text-muted text-sm">
          {n}
        </p>
      ))}
      {scenarios.length === 0 ? (
        <p className="text-muted">Nenhuma loja entrega todas as peças nesse CEP.</p>
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          {scenarios.map((sc, i) => (
            <section
              key={sc.id}
              data-testid="scenario"
              className={cn(
                "border-line bg-surface flex flex-col gap-4 rounded-lg border p-5",
                i === 0 && "border-accent",
              )}
            >
              <header>
                <h2 className="wide text-xl font-bold">{sc.title}</h2>
                <p className="text-muted text-sm">{sc.description}</p>
              </header>
              <div>
                <p className="wide num text-3xl font-bold">{formatBRL(sc.totalCents)}</p>
                <p className="text-muted num text-sm">
                  {formatBRL(sc.itemsCents)} em peças +{" "}
                  {sc.shippingCents ? `${formatBRL(sc.shippingCents)} de frete` : "frete grátis"}
                </p>
                <p className="text-muted num text-sm">
                  No cartão: {formatBRL(sc.cardTotalCents)}. Chega em {days(sc.maxDays)}.
                </p>
              </div>
              {sc.groups.map((g) => (
                <div key={g.storeSlug} className="border-line border-t pt-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-semibold">{g.storeName}</h3>
                    <span className="num text-sm">{formatBRL(g.subtotalCents)}</span>
                  </div>
                  <p className="text-muted num mb-2 text-xs">
                    Frete {g.shipping.cents ? formatBRL(g.shipping.cents) : "grátis"},{" "}
                    {days(g.shipping.days)}
                    {g.shipping.kind === "regra" ? " (estimado)" : ""}
                  </p>
                  <ul className="grid gap-1 text-sm">
                    {g.lines.map((l) => (
                      <li key={l.item.key} className="flex justify-between gap-2">
                        <a
                          href={l.offer.url}
                          target="_blank"
                          rel="sponsored nofollow noopener"
                          className="hover:text-accent underline-offset-2 hover:underline"
                        >
                          {l.item.quantity > 1 && `${l.item.quantity}x `}
                          {l.item.label}
                        </a>
                        <span className="num text-muted shrink-0">
                          {formatBRL(l.offer.unitCents * l.item.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <div className="mt-auto">
                <ShareList text={purchaseText(sc, (c) => formatBRL(c))} />
              </div>
            </section>
          ))}
        </div>
      )}
      <p className="text-muted text-xs">
        <Badge tone="neutral">Afiliado</Badge> Alguns links são de afiliado: o MontaPC pode receber
        comissão, sem custo para você. Isso não muda a ordem dos preços.{" "}
        <Link href="/transparencia" className="underline">
          Como funciona
        </Link>
      </p>
    </div>
  );
}

export default function ComprarPage({ searchParams }: PageProps<"/comprar">) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <h1 className="wide mb-2 text-3xl font-bold">Onde comprar</h1>
      <p className="text-muted mb-6">
        Até três jeitos de fechar a compra: o mais barato, tudo numa loja só e um meio-termo.
      </p>
      <Suspense fallback={<p className="text-muted">Calculando…</p>}>
        <Purchase searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
