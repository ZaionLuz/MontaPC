import type { PrismaClient } from "@/generated/prisma/client";
import { refreshMlTokens, type MlTokenProvider } from "@/integrations/mercadolivre/client";

const ID = "mercadolivre";

/**
 * Token do ML: usa ML_ACCESS_TOKEN fixo se houver (teste rápido); senão guarda o par
 * access/refresh no banco e renova sozinho, porque o refresh token muda a cada uso.
 */
export function mlTokenProvider(db: PrismaClient, env: NodeJS.ProcessEnv): MlTokenProvider | null {
  if (env.ML_ACCESS_TOKEN) return async () => env.ML_ACCESS_TOKEN!;
  const { ML_CLIENT_ID: clientId, ML_CLIENT_SECRET: clientSecret } = env;
  if (!clientId || !clientSecret) return null;

  return async () => {
    const saved = await db.integrationCredential.findUnique({ where: { id: ID } });
    if (saved && saved.expiresAt > new Date()) return saved.accessToken;
    const refreshToken = saved?.refreshToken ?? env.ML_REFRESH_TOKEN;
    if (!refreshToken) throw new Error("Mercado Livre sem refresh token: defina ML_REFRESH_TOKEN");
    const t = await refreshMlTokens({ clientId, clientSecret, refreshToken });
    await db.integrationCredential.upsert({
      where: { id: ID },
      create: { id: ID, ...t },
      update: t,
    });
    return t.accessToken;
  };
}
