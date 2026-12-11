import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-line mt-16 border-t">
      <div className="text-muted mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-sm sm:flex-row sm:justify-between">
        <p className="max-w-2xl">
          Alguns links para lojas são de afiliado: se você comprar por eles, o MontaPC pode receber
          uma comissão, sem custo extra para você. Isso não muda a ordem dos preços.
        </p>
        <nav aria-label="Institucional" className="flex gap-4">
          <Link
            href="/transparencia"
            className="hover:text-foreground underline-offset-2 hover:underline"
          >
            Transparência
          </Link>
          <Link
            href="/privacidade"
            className="hover:text-foreground underline-offset-2 hover:underline"
          >
            Privacidade
          </Link>
        </nav>
      </div>
    </footer>
  );
}
