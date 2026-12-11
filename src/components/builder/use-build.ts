"use client";

import { useEffect, useMemo, useState } from "react";
import {
  buildSelectionSchema,
  emptySelection,
  selectionItems,
  toBuildParts,
  type BuildSelection,
} from "@/domain/build";
import { checkBuild, estimatePower, missingCategories } from "@/domain/compat";
import type { CatalogPart } from "@/domain/parts";
import { bestOffer, totals } from "@/domain/pricing";
import type { CatalogItem } from "@/server/catalog/queries";

const STORAGE_KEY = "montapc:build:v1";

/** Resultado derivado de uma seleção: peças, compatibilidade, consumo e totais. */
export function useBuildView(items: CatalogItem[], selection: BuildSelection) {
  const bySlug = useMemo(() => new Map(items.map((i) => [i.slug, i])), [items]);
  const [now] = useState(() => new Date());
  return useMemo(() => {
    const parts = toBuildParts(selection, bySlug as Map<string, CatalogPart>);
    const lines = selectionItems(selection).flatMap(({ slug, quantity }) => {
      const item = bySlug.get(slug);
      return item ? [{ item, quantity, offer: bestOffer(item.offers) }] : [];
    });
    return {
      bySlug,
      parts,
      lines,
      check: checkBuild(parts),
      power: estimatePower(parts),
      missing: missingCategories(parts),
      totals: totals(lines, now),
      now,
    };
  }, [bySlug, selection, now]);
}

export type BuildView = ReturnType<typeof useBuildView>;

/** Seleção editável, guardada no navegador (a menos que venha de uma build salva). */
export function useBuildSelection(initial?: BuildSelection) {
  const [selection, setSelection] = useState<BuildSelection>(initial ?? emptySelection());
  const [loaded, setLoaded] = useState(Boolean(initial));

  useEffect(() => {
    if (initial) return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? buildSelectionSchema.safeParse(JSON.parse(raw)) : null;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- leitura única do localStorage após hidratar
      if (parsed?.success) setSelection(parsed.data);
    } catch {
      /* ignora rascunho corrompido */
    }
    setLoaded(true);
  }, [initial]);

  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(selection));
  }, [selection, loaded]);

  return { selection, setSelection, loaded };
}
