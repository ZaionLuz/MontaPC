import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <nav aria-label="Admin" className="mb-6 flex flex-wrap gap-4 text-sm">
        <Link href="/admin" className="hover:text-accent font-semibold">
          Painel
        </Link>
        <Link href="/admin/revisao" className="hover:text-accent">
          Revisar casamentos
        </Link>
        <Link href="/admin/csv" className="hover:text-accent">
          Importar CSV
        </Link>
        <Link href="/admin/usados" className="hover:text-accent">
          Usados
        </Link>
      </nav>
      {children}
    </div>
  );
}
