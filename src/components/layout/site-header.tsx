import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  return (
    <header className="border-line bg-background/90 sticky top-0 z-30 border-b backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4">
        <Link href="/" className="wide text-lg font-bold">
          Monta<span className="text-accent">PC</span>
        </Link>
        <nav aria-label="Principal" className="flex items-center gap-0.5 text-sm sm:gap-1">
          <Link href="/montar" className="hover:bg-surface-2 rounded-md px-2 py-1.5 sm:px-3">
            Montar
          </Link>
          <Link href="/simples" className="hover:bg-surface-2 rounded-md px-2 py-1.5 sm:px-3">
            <span className="sm:hidden">Orçamento</span>
            <span className="max-sm:hidden">Sugestões por orçamento</span>
          </Link>
          <Link href="/notebooks" className="hover:bg-surface-2 rounded-md px-2 py-1.5 sm:px-3">
            Notebooks
          </Link>
        </nav>
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
