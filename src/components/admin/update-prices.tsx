"use client";

import { useActionState } from "react";
import { updatePricesAction, type UpdateState } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { SummaryList } from "./summary-list";

export function UpdatePrices() {
  const [state, action, pending] = useActionState<UpdateState>(updatePricesAction, {});
  return (
    <form action={action} className="grid gap-3">
      <Button type="submit" disabled={pending} className="justify-self-start">
        {pending ? "Atualizando…" : "Atualizar preços agora"}
      </Button>
      {state.error && <p className="text-error text-sm">{state.error}</p>}
      {state.summaries && <SummaryList summaries={state.summaries} />}
    </form>
  );
}
