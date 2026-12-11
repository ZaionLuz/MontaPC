import { Suspense } from "react";
import { CsvUpload } from "@/components/admin/csv-upload";
import { requireAdmin } from "@/server/admin/auth";
import { db } from "@/server/db";

async function Upload() {
  await requireAdmin();
  const stores = await db.store.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
    select: { slug: true, name: true },
  });
  return <CsvUpload stores={stores} />;
}

export default function AdminCsvPage() {
  return (
    <div className="grid gap-4">
      <h1 className="wide text-2xl font-bold">Importar ofertas por CSV</h1>
      <p className="text-muted max-w-2xl text-sm">
        Colunas aceitas: id/sku, título, preço, preço PIX, parcelas, valor da parcela, link,
        estoque, EAN, MPN e condição. Separador vírgula ou ponto e vírgula. Ofertas da mesma loja
        que não vierem no arquivo ficam sem estoque.
      </p>
      <Suspense fallback={<p className="text-muted">Carregando…</p>}>
        <Upload />
      </Suspense>
    </div>
  );
}
