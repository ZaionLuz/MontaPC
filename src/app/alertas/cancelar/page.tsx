import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { unsubscribeAlertAction } from "../actions";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Cancelar alerta de preço", robots: { index: false } };

// Botão em vez de ação direta no link: leitores de e-mail que abrem links sozinhos não disparam nada.
async function Content({
  searchParams,
}: {
  searchParams: PageProps<"/alertas/cancelar">["searchParams"];
}) {
  const sp = await searchParams;
  if (sp.ok) {
    return (
      <p role="status">
        Alerta cancelado. Você não recebe mais e-mails sobre ele.{" "}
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
    <form action={unsubscribeAlertAction}>
      <input type="hidden" name="t" value={typeof sp.t === "string" ? sp.t : ""} />
      <Button type="submit">Cancelar alerta</Button>
    </form>
  );
}

export default function Page({ searchParams }: PageProps<"/alertas/cancelar">) {
  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <h1 className="wide mb-4 text-2xl font-bold">Cancelar alerta de preço</h1>
      <Suspense>
        <Content searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
