"use client";

import { ChevronUpIcon } from "lucide-react";
import { useState } from "react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  addMulti,
  emptySelection,
  removeMulti,
  removeSingle,
  setQuantity,
  setSingle,
  type BuildSelection,
} from "@/domain/build";
import { formatBRL } from "@/domain/pricing";
import type { CatalogItem } from "@/server/catalog/queries";
import { cn } from "@/lib/utils";
import { BuildSummary } from "./build-summary";
import type { CategoryDef } from "./categories";
import { PartPicker } from "./part-picker";
import { SlotList } from "./slot-list";
import { useBuildSelection, useBuildView } from "./use-build";

const DOT = { error: "bg-error", warning: "bg-warn", ok: "bg-ok" } as const;

export function Builder({
  items,
  initial,
  forkedFrom,
}: {
  items: CatalogItem[];
  initial?: BuildSelection;
  forkedFrom?: string | null;
}) {
  const { selection, setSelection } = useBuildSelection(initial);
  const view = useBuildView(items, selection);
  const [picking, setPicking] = useState<CategoryDef | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const pick = (slug: string) => {
    if (!picking) return;
    setSelection((s) =>
      picking.multi ? addMulti(s, picking.slot, slug) : setSingle(s, picking.slot, slug),
    );
    setPickerOpen(false);
  };

  const summary = (
    <BuildSummary
      view={view}
      selection={selection}
      forkedFrom={forkedFrom}
      onClear={() => setSelection(emptySelection())}
    />
  );

  return (
    <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 pt-6 pb-32 lg:grid-cols-[minmax(0,1fr)_380px] lg:pb-10">
      <section aria-labelledby="build-title">
        <h1 id="build-title" className="wide text-2xl font-bold sm:text-3xl">
          Monte seu PC
        </h1>
        <p className="text-muted mt-1 mb-5 max-w-xl">
          Escolha peça por peça. A lista de cada categoria já mostra só o que é compatível com o que
          você escolheu.
        </p>
        <SlotList
          selection={selection}
          view={view}
          onChoose={(c) => {
            setPicking(c);
            setPickerOpen(true);
          }}
          onRemove={(c, slug) =>
            setSelection((s) => (c.multi ? removeMulti(s, c.slot, slug) : removeSingle(s, c.slot)))
          }
          onQuantity={(c, slug, q) =>
            c.multi && setSelection((s) => setQuantity(s, c.slot, slug, q))
          }
        />
      </section>

      <aside className="hidden lg:block">
        <div className="border-line bg-surface sticky top-20 rounded-[var(--radius)] border p-5">
          {summary}
        </div>
      </aside>

      {/* Celular: barra inferior com total e status; abre o resumo. */}
      <Sheet>
        <div className="border-line bg-surface/95 fixed inset-x-0 bottom-0 z-30 border-t backdrop-blur lg:hidden">
          <SheetTrigger asChild>
            <button
              className="flex w-full items-center gap-3 px-4 py-3 text-left"
              data-testid="mobile-bar"
            >
              <span
                className={cn(
                  "size-2.5 shrink-0 rounded-full",
                  view.lines.length ? DOT[view.check.status] : "bg-line",
                )}
              />
              <span className="flex-1">
                <span className="wide num block text-xl font-bold">
                  {formatBRL(view.totals.pixCents)}
                </span>
                <span className="num text-muted text-xs">
                  no PIX, {view.power.loadW} W estimados
                </span>
              </span>
              <span className="text-accent flex items-center gap-1 text-sm">
                Resumo <ChevronUpIcon className="size-4" />
              </span>
            </button>
          </SheetTrigger>
        </div>
        <SheetContent title="Resumo da build" side="bottom">
          <div className="p-5">{summary}</div>
        </SheetContent>
      </Sheet>

      <PartPicker
        category={picking}
        items={items}
        build={view.parts}
        now={view.now}
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onPick={pick}
      />
    </div>
  );
}
