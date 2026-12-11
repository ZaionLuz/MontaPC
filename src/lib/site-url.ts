/** URL pública do site: SITE_URL, ou o domínio de produção que a Vercel informa sozinha. */
export function siteUrl(env: Record<string, string | undefined> = process.env): string {
  const url =
    env.SITE_URL ||
    (env.VERCEL_PROJECT_PRODUCTION_URL && `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
    "http://localhost:3000";
  return url.replace(/\/$/, "");
}
