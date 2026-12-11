import { z } from "zod";
import type { CarrierQuote, PackageInput, ShippingQuoter } from "./types";

const optionSchema = z.object({
  name: z.string(),
  price: z.union([z.string(), z.number()]).nullish(),
  custom_price: z.union([z.string(), z.number()]).nullish(),
  delivery_range: z.object({ min: z.number(), max: z.number() }).nullish(),
  delivery_time: z.number().nullish(),
  error: z.string().nullish(),
  company: z.object({ name: z.string() }).nullish(),
});

/** Cotação pela API do Melhor Envio (token em MELHOR_ENVIO_TOKEN). Escolhe a opção mais barata. */
export class MelhorEnvioQuoter implements ShippingQuoter {
  constructor(
    private readonly token: string,
    private readonly fetchImpl: typeof fetch = fetch,
    private readonly baseUrl = "https://www.melhorenvio.com.br",
  ) {}

  async quote({ fromCep, toCep, pkg }: { fromCep: string; toCep: string; pkg: PackageInput }) {
    const res = await this.fetchImpl(`${this.baseUrl}/api/v2/me/shipment/calculate`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${this.token}`,
        accept: "application/json",
        "content-type": "application/json",
        "user-agent": "MontaPC (contato pelo site)",
      },
      body: JSON.stringify({
        from: { postal_code: fromCep },
        to: { postal_code: toCep },
        package: {
          weight: pkg.weightKg,
          width: pkg.widthCm,
          height: pkg.heightCm,
          length: pkg.lengthCm,
        },
        options: { insurance_value: pkg.insuranceCents / 100, receipt: false, own_hand: false },
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Melhor Envio respondeu ${res.status}`);
    const options = z.array(z.unknown()).parse(await res.json());
    let best: CarrierQuote | null = null;
    for (const raw of options) {
      const o = optionSchema.safeParse(raw);
      if (!o.success || o.data.error) continue;
      const price = Number(o.data.custom_price ?? o.data.price);
      if (!Number.isFinite(price) || price <= 0) continue;
      const cents = Math.round(price * 100);
      const min = o.data.delivery_range?.min ?? o.data.delivery_time ?? 0;
      const max = o.data.delivery_range?.max ?? o.data.delivery_time ?? min;
      if (!best || cents < best.cents) {
        best = {
          cents,
          days: [min, max],
          carrier: `${o.data.company?.name ?? ""} ${o.data.name}`.trim(),
        };
      }
    }
    return best;
  }
}
