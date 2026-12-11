import { db } from "@/server/db";

/**
 * Saída para a loja: registra o clique (sem dado pessoal) e redireciona
 * para o link de afiliado, quando houver, ou o link normal da oferta.
 */
export async function GET(request: Request, ctx: RouteContext<"/ir/[offerId]">) {
  const { offerId } = await ctx.params;
  const offer = await db.offer.findUnique({
    where: { id: offerId },
    select: { id: true, storeId: true, url: true, affiliateUrl: true },
  });
  if (!offer) return new Response("Oferta não encontrada", { status: 404 });
  const context = (new URL(request.url).searchParams.get("de") ?? "site").slice(0, 20);
  await db.clickLog
    .create({ data: { offerId: offer.id, storeId: offer.storeId, context } })
    .catch(() => null);
  return new Response(null, {
    status: 302,
    headers: {
      location: offer.affiliateUrl ?? offer.url,
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow",
    },
  });
}
