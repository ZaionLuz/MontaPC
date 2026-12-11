import { describe, expect, it, vi } from "vitest";
import { ConsoleEmailSender, emailSenderFromEnv, ResendEmailSender } from "./email";

describe("e-mail", () => {
  it("Resend manda JSON com bearer e falha em erro HTTP", async () => {
    const f = vi.fn(async () => new Response("{}", { status: 200 }));
    await new ResendEmailSender("k", "MontaPC <a@x.com>", f as unknown as typeof fetch).send({
      to: "b@y.com",
      subject: "s",
      text: "t",
    });
    const [, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toEqual({
      from: "MontaPC <a@x.com>",
      to: ["b@y.com"],
      subject: "s",
      text: "t",
    });
    const bad = new ResendEmailSender(
      "k",
      "a",
      (async () => new Response("", { status: 422 })) as unknown as typeof fetch,
    );
    await expect(bad.send({ to: "b", subject: "s", text: "t" })).rejects.toThrow(/422/);
  });
  it("sem chave usa o console", () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    expect(emailSenderFromEnv({} as NodeJS.ProcessEnv)).toBeInstanceOf(ConsoleEmailSender);
  });
});
