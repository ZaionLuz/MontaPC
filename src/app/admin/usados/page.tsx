import { Suspense } from "react";
import { toggleUsedOfferAction } from "../actions";
import { UsedForm } from "@/components/admin/used-form";
import { Button } from "@/components/ui/button";
import { formatBRL } from "@/domain/pricing";
import { requireAdmin } from "@/server/admin/auth";
import { db } from "@/server/db";

async function Content() {
  await requireAdmin();
  const [parts, offers] = await Promise.all([
    db.part.findMany({
      where: { active: true },
      orderBy: [{ type: "asc" }, { brand: "asc" }, { model: "asc" }],
      select: { id: true, brand: true, model: true },
    }),
    db.manualOffer.findMany({
      where: { buildId: null },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { part: { select: { brand: true, model: true } } },
    }),
  ]);
  return (
    <div className="grid gap-8">
      <UsedForm parts={parts.map((p) => ({ id: p.id, name: `${p.brand} ${p.model}` }))} />
      <ul className="grid gap-2">
        {offers.map((o) => (
          <li
            key={o.id}
            className="border-line flex flex-wrap items-center justify-between gap-3 rounded-md border p-3 text-sm"
          >
            <span className={o.active ? "" : "text-muted line-through"}>
              {o.part.brand} {o.part.model}: {formatBRL(o.priceCents)} ({o.platform})
            </span>
            <form action={toggleUsedOfferAction}>
              <input type="hidden" name="id" value={o.id} />
              <Button type="submit" size="sm" variant="ghost">
                {o.active ? "Tirar do ar" : "Voltar ao ar"}
              </Button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AdminUsedPage() {
  return (
    <div className="grid gap-4">
      <h1 className="wide text-2xl font-bold">Usados conferidos</h1>
      <p className="text-muted max-w-2xl text-sm">
        Cadastro manual de anúncios de usados que você conferiu. O site não lê nem copia anúncios
        dessas plataformas automaticamente. Tire do ar quando o anúncio acabar.
      </p>
      <Suspense fallback={<p className="text-muted">Carregando…</p>}>
        <Content />
      </Suspense>
    </div>
  );
}
