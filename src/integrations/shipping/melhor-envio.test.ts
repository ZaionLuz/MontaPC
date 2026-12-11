import { describe, expect, it, vi } from "vitest";
import { MelhorEnvioQuoter } from "./melhor-envio";

const pkg = { weightKg: 3, widthCm: 30, heightCm: 20, lengthCm: 40, insuranceCents: 300000 };

describe("MelhorEnvioQuoter", () => {
  it("escolhe a opção mais barata e ignora as com erro", async () => {
    const fetchImpl = vi.fn(async () =>
      Response.json([
        {
          name: "SEDEX",
          price: "58.40",
          delivery_range: { min: 2, max: 3 },
          company: { name: "Correios" },
        },
        {
          name: ".Package",
          price: "31.20",
          delivery_range: { min: 4, max: 6 },
          company: { name: "Jadlog" },
        },
        { name: "Mini", error: "Peso excede o limite" },
      ]),
    );
    const q = new MelhorEnvioQuoter("tok", fetchImpl as unknown as typeof fetch);
    expect(await q.quote({ fromCep: "13280000", toCep: "01310100", pkg })).toEqual({
      cents: 3120,
      days: [4, 6],
      carrier: "Jadlog .Package",
    });
    const [, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(new Headers(init.headers).get("authorization")).toBe("Bearer tok");
  });

  it("erro HTTP vira exceção; nenhuma opção vira null", async () => {
    const fail = new MelhorEnvioQuoter(
      "t",
      (async () => new Response("", { status: 401 })) as unknown as typeof fetch,
    );
    await expect(fail.quote({ fromCep: "1", toCep: "2", pkg })).rejects.toThrow(/401/);
    const empty = new MelhorEnvioQuoter("t", (async () =>
      Response.json([])) as unknown as typeof fetch);
    expect(await empty.quote({ fromCep: "1", toCep: "2", pkg })).toBeNull();
  });
});
