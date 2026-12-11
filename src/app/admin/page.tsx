import { Suspense } from "react";
import { io } from "next/cache";
import { logoutAction } from "./actions";
import { UpdatePrices } from "@/components/admin/update-prices";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { staleCutoff } from "@/domain/pricing";
import { cn } from "@/lib/utils";
import { requireAdmin } from "@/server/admin/auth";
import { db } from "@/server/db";

const dt = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" });

async function Dashboard() {
  await requireAdmin();
  await io();
  const staleBefore = staleCutoff();
  const [stores, byStatus, stale, demo] = await Promise.all([
    db.store.findMany({
      orderBy: { name: "asc" },
      include: {
        sourceRuns: { orderBy: { startedAt: "desc" }, take: 1 },
        _count: {
          select: {
            offers: { where: { inStock: true, matchStatus: { in: ["AUTO", "APPROVED"] } } },
          },
        },
      },
    }),
    db.offer.groupBy({ by: ["matchStatus"], _count: true }),
    db.offer.count({
      where: {
        inStock: true,
        matchStatus: { in: ["AUTO", "APPROVED"] },
        priceCheckedAt: { lt: staleBefore },
      },
    }),
    db.offer.count({ where: { source: "DEMO" } }),
  ]);
  const count = (s: string) => byStatus.find((b) => b.matchStatus === s)?._count ?? 0;
  const env = process.env;
  const config = [
    [
      "Mercado Livre",
      env.ML_ACCESS_TOKEN || (env.ML_CLIENT_ID && env.ML_CLIENT_SECRET)
        ? "API real"
        : env.DEMO_OFFERS === "true"
          ? "mock"
          : "desligado",
    ],
    ["Feeds (PRICE_FEEDS)", env.PRICE_FEEDS ? "configurado" : "nenhum"],
    ["Links de afiliado", env.AFFILIATE_LINKS ? "configurado" : "nenhum"],
    ["Cron (CRON_SECRET)", env.CRON_SECRET ? "protegido" : "sem segredo, rota fechada"],
  ] as const;

  return (
    <div className="grid gap-8">
      <section className="grid gap-3 sm:grid-cols-4">
        {[
          ["No ar", count("AUTO") + count("APPROVED"), "ok"],
          ["Para revisar", count("PENDING_REVIEW"), count("PENDING_REVIEW") ? "warn" : "ok"],
          ["Desatualizadas (24h)", stale, stale ? "warn" : "ok"],
          ["Demo", demo, demo ? "warn" : "ok"],
        ].map(([label, n, tone]) => (
          <div key={label} className="border-line bg-surface rounded-lg border p-4">
            <p className="text-muted text-sm">{label}</p>
            <p className={cn("wide num text-3xl font-bold", tone === "warn" && "text-warn")}>{n}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-3">
        <h2 className="wide text-lg font-bold">Atualizar preços</h2>
        <UpdatePrices />
      </section>

      <section className="grid gap-3">
        <h2 className="wide text-lg font-bold">Saúde por loja</h2>
        <div className="border-line overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="text-muted text-left">
              <tr>
                <th className="p-3 font-medium">Loja</th>
                <th className="p-3 font-medium">Ofertas no ar</th>
                <th className="p-3 font-medium">Última execução</th>
                <th className="p-3 font-medium">Resultado</th>
              </tr>
            </thead>
            <tbody>
              {stores.map((s) => {
                const run = s.sourceRuns[0];
                return (
                  <tr key={s.id} className="border-line border-t">
                    <td className="p-3 font-medium">{s.name}</td>
                    <td className="num p-3">{s._count.offers}</td>
                    <td className="num p-3">
                      {run ? `${dt.format(run.startedAt)} (${run.source || "?"})` : "nunca"}
                    </td>
                    <td className="p-3">
                      {!run ? (
                        <Badge tone="neutral">sem fonte</Badge>
                      ) : run.ok ? (
                        <span className="num">
                          <Badge tone="ok">ok</Badge> {run.offersSaved}/{run.offersSeen} gravados,{" "}
                          {run.pendingCount} p/ revisão
                        </span>
                      ) : (
                        <span>
                          <Badge tone="error">falhou</Badge>{" "}
                          <span className="text-error">{run.error}</span>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid gap-3">
        <h2 className="wide text-lg font-bold">Configuração</h2>
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          {config.map(([k, v]) => (
            <div key={k} className="border-line flex justify-between rounded-md border p-3">
              <dt className="text-muted">{k}</dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}

export default function AdminPage() {
  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="wide text-2xl font-bold">Painel de preços</h1>
        <form action={logoutAction}>
          <Button variant="ghost" size="sm" type="submit">
            Sair
          </Button>
        </form>
      </div>
      <Suspense fallback={<p className="text-muted">Carregando…</p>}>
        <Dashboard />
      </Suspense>
    </>
  );
}
