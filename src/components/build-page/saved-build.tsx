"use client";

import { CompatStatus, Totals } from "@/components/builder/build-summary";
import { PowerGauge } from "@/components/builder/power-gauge";
import { SlotList } from "@/components/builder/slot-list";
import { useBuildView } from "@/components/builder/use-build";
import type { BuildSelection } from "@/domain/build";
import type { CatalogItem } from "@/server/catalog/queries";

export function SavedBuild({
  items,
  selection,
}: {
  items: CatalogItem[];
  selection: BuildSelection;
}) {
  const view = useBuildView(items, selection);
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
      <SlotList selection={selection} view={view} readOnly />
      <aside className="border-line bg-surface flex flex-col gap-6 rounded-[var(--radius)] border p-5 lg:sticky lg:top-20 lg:self-start">
        <Totals view={view} />
        <PowerGauge power={view.power} psuWatts={view.parts.psu?.specs.wattage} />
        <CompatStatus view={view} />
      </aside>
    </div>
  );
}
