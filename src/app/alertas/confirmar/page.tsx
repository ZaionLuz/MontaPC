import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { confirmAlertAction } from "../actions";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Confirmar alerta de preço", robots: { index: false } };

// Botão em vez de ação direta no link: leitores de e-mail que abrem links sozinhos não disparam nada.
async function Content({
  searchParams,
}: {
  searchParams: PageProps<"/alertas/confirmar">["searchParams"];
}) {
  const sp = await searchParams;
  if (sp.ok) {
    return (
      <p role="status">
        Alerta confirmado. Avisamos por e-mail quando o preço chegar no valor.{" "}
        {typeof sp.p === "string" && (
          <Link href={`/peca/${sp.p}`} className="text-accent underline">
            Voltar para a peça
          </Link>
        )}
      </p>
    );
  }
  if (sp.erro) return <p className="text-error">Link inválido ou expirado.</p>;
  return (
    <form action={confirmAlertAction}>
      <input type="hidden" name="t" value={typeof sp.t === "string" ? sp.t : ""} />
      <Button type="submit">Confirmar alerta</Button>
    </form>
  );
}

export default function Page({ searchParams }: PageProps<"/alertas/confirmar">) {
  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <h1 className="wide mb-4 text-2xl font-bold">Confirmar alerta de preço</h1>
      <Suspense>
        <Content searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
