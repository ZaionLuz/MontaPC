import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BuilderSkeleton } from "@/components/builder/builder-skeleton";
import { SavedBuild } from "@/components/build-page/saved-build";
import { Button } from "@/components/ui/button";
import { getSavedBuild } from "@/server/builds";
import { getBuilderCatalog } from "@/server/catalog/queries";

export async function generateMetadata({ params }: PageProps<"/b/[code]">): Promise<Metadata> {
  const { code } = await params;
  const b = await getSavedBuild(code);
  return b
    ? { title: b.name, description: "Build montada no MontaPC, com preços atualizados." }
    : {};
}

async function Content({ params }: { params: PageProps<"/b/[code]">["params"] }) {
  const { code } = await params;
  const [build, items] = await Promise.all([getSavedBuild(code), getBuilderCatalog()]);
  if (!build) notFound();
  const created = new Date(build.createdAt).toLocaleDateString("pt-BR");
  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="wide text-2xl font-bold sm:text-3xl">{build.name}</h1>
          <p className="text-muted mt-1 text-sm">
            Salva em {created}. Os preços mostrados são os de agora.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href={`/montar?de=${build.code}`}>Editar uma cópia</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/comparar?a=${build.code}`}>Comparar com outra</Link>
          </Button>
        </div>
      </div>
      <SavedBuild items={items} selection={build.selection} />
    </>
  );
}

export default function BuildPage({ params }: PageProps<"/b/[code]">) {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 pt-6 pb-10">
      <Suspense fallback={<BuilderSkeleton />}>
        <Content params={params} />
      </Suspense>
    </main>
  );
}
