import { constantTimeEqual } from "@/server/admin/session-token";
import { runConfiguredUpdate } from "@/server/prices/run";

export const maxDuration = 300;

/**
 * Job de preços. A Vercel Cron chama com "Authorization: Bearer $CRON_SECRET";
 * qualquer outro agendador pode fazer o mesmo.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization") ?? "";
  if (!secret || !constantTimeEqual(auth, `Bearer ${secret}`)) {
    return Response.json({ error: "não autorizado" }, { status: 401 });
  }
  const summaries = await runConfiguredUpdate();
  const ok = summaries.every((s) => s.ok);
  return Response.json(
    {
      ok,
      sources: summaries.map((s) => ({ ...s, logs: s.logs.slice(-20) })),
    },
    { status: ok ? 200 : 207 },
  );
}
