"use client";

import { useActionState } from "react";
import { addUsedOfferAction, type UsedState } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";

const PLATFORMS = ["OLX", "Facebook Marketplace", "Enjoei", "Mercado Livre (usado)", "Outro"];

export function UsedForm({ parts }: { parts: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState<UsedState, FormData>(addUsedOfferAction, {});
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <div className="grid gap-1 sm:col-span-2">
        <Label htmlFor="u-part">Peça</Label>
        <Select id="u-part" name="partId" required>
          {parts.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="grid gap-1">
        <Label htmlFor="u-platform">Plataforma</Label>
        <Select id="u-platform" name="platform">
          {PLATFORMS.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </Select>
      </div>
      <div className="grid gap-1">
        <Label htmlFor="u-price">Preço (R$)</Label>
        <Input id="u-price" name="price" inputMode="decimal" required />
      </div>
      <div className="grid gap-1 sm:col-span-2">
        <Label htmlFor="u-url">Link do anúncio</Label>
        <Input id="u-url" name="url" type="url" required />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="u-city">Cidade</Label>
        <Input id="u-city" name="city" />
      </div>
      <div className="grid gap-1">
        <Label htmlFor="u-note">Observação</Label>
        <Input id="u-note" name="note" placeholder="Ex.: com nota fiscal, 1 ano de uso" />
      </div>
      {state.error && <p className="text-error text-sm sm:col-span-2">{state.error}</p>}
      {state.ok && <p className="text-ok text-sm sm:col-span-2">Anúncio cadastrado.</p>}
      <Button type="submit" disabled={pending} className="justify-self-start">
        {pending ? "Salvando…" : "Cadastrar usado"}
      </Button>
    </form>
  );
}
