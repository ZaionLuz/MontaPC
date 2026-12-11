"use client";

import { useActionState } from "react";
import { uploadCsvAction, type UpdateState } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { SummaryList } from "./summary-list";

export function CsvUpload({ stores }: { stores: { slug: string; name: string }[] }) {
  const [state, action, pending] = useActionState<UpdateState, FormData>(uploadCsvAction, {});
  return (
    <form action={action} className="grid max-w-xl gap-4">
      <div className="grid gap-1">
        <Label htmlFor="store">Loja</Label>
        <Select id="store" name="store" required>
          {stores.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="grid gap-1">
        <Label htmlFor="file">Arquivo CSV (até 5 MB)</Label>
        <Input id="file" name="file" type="file" accept=".csv,text/csv" required className="pt-2" />
      </div>
      <Button type="submit" disabled={pending} className="justify-self-start">
        {pending ? "Importando…" : "Importar ofertas"}
      </Button>
      {state.error && <p className="text-error text-sm">{state.error}</p>}
      {state.summaries && <SummaryList summaries={state.summaries} />}
    </form>
  );
}
