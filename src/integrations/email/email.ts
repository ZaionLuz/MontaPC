export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

export interface EmailSender {
  send(msg: EmailMessage): Promise<void>;
}

/** Dev/sem conta: só registra no log. */
export class ConsoleEmailSender implements EmailSender {
  readonly sent: EmailMessage[] = [];
  async send(msg: EmailMessage) {
    this.sent.push(msg);
    console.log(`[e-mail] para ${msg.to}: ${msg.subject}\n${msg.text}`);
  }
}

/** Envio pela API do Resend (RESEND_API_KEY + EMAIL_FROM com domínio verificado). */
export class ResendEmailSender implements EmailSender {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}
  async send(msg: EmailMessage) {
    const res = await this.fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${this.apiKey}`, "content-type": "application/json" },
      body: JSON.stringify({ from: this.from, to: [msg.to], subject: msg.subject, text: msg.text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Resend respondeu ${res.status}`);
  }
}

export function emailSenderFromEnv(env: NodeJS.ProcessEnv = process.env): EmailSender {
  if (env.RESEND_API_KEY && env.EMAIL_FROM)
    return new ResendEmailSender(env.RESEND_API_KEY, env.EMAIL_FROM);
  return new ConsoleEmailSender();
}
