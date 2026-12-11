import { Suspense } from "react";
import { reviewOfferAction } from "../actions";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { atStore, formatBRL } from "@/domain/pricing";
import { requireAdmin } from "@/server/admin/auth";
import { db } from "@/server/db";

async function Queue() {
  await requireAdmin();
  const [offers, total] = await Promise.all([
    db.offer.findMany({
      where: { matchStatus: "PENDING_REVIEW" },
      orderBy: [{ matchConfidence: "desc" }, { updatedAt: "desc" }],
      take: 50,
      include: { store: { select: { name: true } }, part: { select: { id: true, type: true } } },
    }),
    db.offer.count({ where: { matchStatus: "PENDING_REVIEW" } }),
  ]);
  if (!offers.length) {
    return (
      <p className="text-muted">
        Nada para revisar. Os anúncios novos casados com segurança já estão no ar.
      </p>
    );
  }
  const types = [...new Set(offers.map((o) => o.part.type))];
  const parts = await db.part.findMany({
    where: { type: { in: types }, active: true },
    orderBy: [{ brand: "asc" }, { model: "asc" }],
    select: { id: true, type: true, brand: true, model: true },
  });

  return (
    <div className="grid gap-3">
      <p className="text-muted text-sm">
        Mostrando {offers.length} de {total}. Aprovar coloca a oferta no ar com a peça escolhida;
        rejeitar esconde o anúncio de vez, mesmo nas próximas atualizações.
      </p>
      <ul className="grid gap-3">
        {offers.map((o) => (
          <li
            key={o.id}
            className="border-line bg-surface rounded-lg border p-4"
            data-testid="review-row"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <a
                href={o.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium hover:underline"
              >
                {o.title}
              </a>
              <span className="num text-sm">
                {formatBRL(o.priceCents)} {atStore(o.store.name)}
              </span>
            </div>
            <p className="text-muted mt-1 text-sm">
              Confiança {Math.round(o.matchConfidence * 100)}%
            </p>
            <form action={reviewOfferAction} className="mt-3 flex flex-wrap items-center gap-2">
              <input type="hidden" name="offerId" value={o.id} />
              <Select name="partId" defaultValue={o.partId} aria-label="Peça" className="sm:w-96">
                {parts
                  .filter((p) => p.type === o.part.type)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.brand} {p.model}
                    </option>
                  ))}
              </Select>
              <Button type="submit" name="decision" value="approve" size="sm">
                Aprovar
              </Button>
              <Button type="submit" name="decision" value="reject" size="sm" variant="danger">
                Rejeitar
              </Button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AdminReviewPage() {
  return (
    <div className="grid gap-4">
      <h1 className="wide text-2xl font-bold">Revisar casamentos</h1>
      <Suspense fallback={<p className="text-muted">Carregando…</p>}>
        <Queue />
      </Suspense>
    </div>
  );
}
