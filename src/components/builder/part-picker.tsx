"use client";

import { SearchIcon } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { facetOptions, matchesQuery } from "@/domain/catalog";
import { filterCandidates, type BuildPart, type BuildParts } from "@/domain/compat";
import { specSummary } from "@/domain/parts";
import { bestOffer, pixOf } from "@/domain/pricing";
import type { CatalogItem } from "@/server/catalog/queries";
import type { CategoryDef } from "./categories";
import { IssueList } from "./issue-list";
import { OfferPrice } from "./price";

type Sort = "price" | "name";

export function PartPicker({
  category,
  items,
  build,
  now,
  open,
  onOpenChange,
  onPick,
}: {
  category: CategoryDef | null;
  items: CatalogItem[];
  build: BuildParts;
  now: Date;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPick: (slug: string) => void;
}) {
  const [text, setText] = useState("");
  const [brand, setBrand] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [facets, setFacets] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<Sort>("price");
  const [showIncompatible, setShowIncompatible] = useState(false);
  const deferredText = useDeferredValue(text);

  const type = category?.type;
  const ofType = useMemo(() => items.filter((i) => i.type === type), [items, type]);
  const brands = useMemo(() => [...new Set(ofType.map((i) => i.brand))].sort(), [ofType]);
  const facetDefs = useMemo(() => (type ? facetOptions(type, ofType) : []), [type, ofType]);

  const rows = useMemo(() => {
    if (!category) return [];
    // Ao trocar uma peça única, a atual não deve "competir" com a candidata.
    const base: BuildParts = { ...build };
    if (!category.multi) delete base[category.slot];
    const maxCents = maxPrice ? Math.round(Number(maxPrice.replace(",", ".")) * 100) : null;
    const filtered = ofType.filter((i) => {
      const best = bestOffer(i.offers);
      return matchesQuery(
        i,
        best ? pixOf(best) : null,
        { text: deferredText, brands: brand ? [brand] : [], maxPriceCents: maxCents, facets },
        specSummary(i).join(" "),
      );
    });
    const checks = filterCandidates(base, filtered as BuildPart[]).map((c) => {
      const item = c.part as unknown as CatalogItem;
      return { ...c, item, best: bestOffer(item.offers) };
    });
    const price = (r: (typeof checks)[number]) =>
      r.best ? pixOf(r.best) : Number.POSITIVE_INFINITY;
    const sorter = (a: (typeof checks)[number], b: (typeof checks)[number]) =>
      sort === "price"
        ? price(a) - price(b)
        : `${a.item.brand} ${a.item.model}`.localeCompare(`${b.item.brand} ${b.item.model}`);
    return [
      ...checks.filter((c) => c.compatible).sort(sorter),
      ...checks.filter((c) => !c.compatible).sort(sorter),
    ];
  }, [category, build, ofType, deferredText, brand, maxPrice, facets, sort]);

  const compatibleCount = rows.filter((r) => r.compatible).length;
  const hiddenCount = rows.length - compatibleCount;
  const visible = showIncompatible ? rows : rows.filter((r) => r.compatible);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {category && (
        <SheetContent
          side="right"
          className="max-md:inset-x-0 max-md:top-auto max-md:bottom-0 max-md:h-[92dvh] max-md:max-w-none max-md:rounded-t-2xl max-md:border-t max-md:border-l-0"
          title={`Escolher ${category.label.toLowerCase()}`}
          description={`${compatibleCount} compatíve${compatibleCount === 1 ? "l" : "is"} com a sua build`}
        >
          <div className="border-line bg-background sticky top-0 z-10 flex flex-col gap-3 border-b px-5 py-4">
            <div className="relative">
              <SearchIcon className="text-muted absolute top-3 left-3 size-4" />
              <Input
                className="pl-9"
                placeholder="Buscar por marca, modelo ou spec"
                value={text}
                onChange={(e) => setText(e.target.value)}
                aria-label="Buscar peça"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <div className="flex flex-col gap-1">
                <Label htmlFor="f-brand" className="text-muted text-xs">
                  Marca
                </Label>
                <Select id="f-brand" value={brand} onChange={(e) => setBrand(e.target.value)}>
                  <option value="">Todas</option>
                  {brands.map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </Select>
              </div>
              {facetDefs.map(({ facet, options }) => (
                <div key={facet.key} className="flex flex-col gap-1">
                  <Label htmlFor={`f-${facet.key}`} className="text-muted text-xs">
                    {facet.label}
                  </Label>
                  <Select
                    id={`f-${facet.key}`}
                    value={facets[facet.key] ?? ""}
                    onChange={(e) => setFacets((f) => ({ ...f, [facet.key]: e.target.value }))}
                  >
                    <option value="">Todos</option>
                    {options.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </Select>
                </div>
              ))}
              <div className="flex flex-col gap-1">
                <Label htmlFor="f-price" className="text-muted text-xs">
                  Até (R$)
                </Label>
                <Input
                  id="f-price"
                  inputMode="numeric"
                  placeholder="Sem limite"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value.replace(/[^\d,]/g, ""))}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="f-sort" className="text-muted text-xs">
                  Ordem
                </Label>
                <Select id="f-sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                  <option value="price">Menor preço</option>
                  <option value="name">Nome</option>
                </Select>
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={showIncompatible} onCheckedChange={setShowIncompatible} />
              Mostrar incompatíveis{hiddenCount > 0 ? ` (${hiddenCount})` : ""}
            </label>
          </div>

          {visible.length === 0 ? (
            <div className="text-muted px-5 py-10 text-sm">
              {rows.length === 0
                ? "Nenhuma peça com esses filtros. Limpe a busca ou os filtros."
                : "Nenhuma peça compatível com esses filtros. Ative “Mostrar incompatíveis” para ver o motivo."}
            </div>
          ) : (
            <ul className="divide-line divide-y">
              {visible.map((r) => {
                const warnings = r.issues.filter((i) => i.severity === "warning");
                const errors = r.issues.filter((i) => i.severity === "error");
                return (
                  <li
                    key={r.item.slug}
                    className={r.compatible ? "px-5 py-4" : "bg-error-soft/40 px-5 py-4"}
                    data-testid="part-row"
                  >
                    <div className="flex gap-4">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">
                          {r.item.brand} {r.item.model}
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {specSummary(r.item).map((s) => (
                            <Badge key={s}>{s}</Badge>
                          ))}
                        </div>
                      </div>
                      <OfferPrice
                        offer={r.best}
                        count={r.item.offers.filter((o) => o.inStock).length}
                        now={now}
                      />
                    </div>
                    {(errors.length > 0 || warnings.length > 0) && (
                      <div className="mt-3">
                        <IssueList issues={[...errors, ...warnings]} compact />
                      </div>
                    )}
                    <div className="mt-3 flex justify-end">
                      <Button
                        size="sm"
                        variant={r.compatible ? "default" : "outline"}
                        onClick={() => onPick(r.item.slug)}
                      >
                        {r.compatible ? "Escolher" : "Escolher mesmo assim"}
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </SheetContent>
      )}
    </Sheet>
  );
}
