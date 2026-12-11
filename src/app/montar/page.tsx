import type { Metadata } from "next";
import { Suspense } from "react";
import { Builder } from "@/components/builder/builder";
import { BuilderSkeleton } from "@/components/builder/builder-skeleton";
import { decodeSelection } from "@/domain/build";
import { getSavedBuild } from "@/server/builds";
import { getBuilderCatalog } from "@/server/catalog/queries";

export const metadata: Metadata = {
  title: "Montar PC",
  description: "Monte seu PC peça por peça com checagem de compatibilidade e preços das lojas.",
};

async function BuilderLoader({
  searchParams,
}: {
  searchParams: PageProps<"/montar">["searchParams"];
}) {
  const sp = await searchParams;
  const from = typeof sp.de === "string" ? sp.de : null;
  const [items, saved] = await Promise.all([
    getBuilderCatalog(),
    from ? getSavedBuild(from) : null,
  ]);
  const fromUrl = saved ? null : decodeSelection(typeof sp.s === "string" ? sp.s : null);
  return (
    <Builder
      key={saved?.code ?? (fromUrl ? String(sp.s) : "rascunho")}
      items={items}
      initial={saved?.selection ?? fromUrl ?? undefined}
      forkedFrom={saved?.code}
    />
  );
}

export default function MontarPage({ searchParams }: PageProps<"/montar">) {
  return (
    <Suspense fallback={<BuilderSkeleton />}>
      <BuilderLoader searchParams={searchParams} />
    </Suspense>
  );
}
