"use client";

import Link from "next/link";
import { useActionState } from "react";
import { createAlertAction, type AlertFormState } from "@/app/peca/actions";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export function AlertForm({
  partSlug,
  suggestedReais,
}: {
  partSlug: string;
  suggestedReais?: number;
}) {
  const [state, action, pending] = useActionState<AlertFormState, FormData>(createAlertAction, {});
  if (state.ok) {
    return (
      <p role="status" className="border-ok bg-ok-soft rounded-md border-l-4 p-3 text-sm">
        Pronto. Mandamos um e-mail de confirmação; o alerta só começa depois que você confirmar.
      </p>
    );
  }
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="partSlug" value={partSlug} />
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1">
          <Label htmlFor="alert-email">Seu e-mail</Label>
          <Input id="alert-email" name="email" type="email" autoComplete="email" required />
        </div>
        <div className="grid gap-1">
          <Label htmlFor="alert-target">Avise quando custar até (R$)</Label>
          <Input
            id="alert-target"
            name="target"
            inputMode="decimal"
            defaultValue={suggestedReais}
            required
          />
        </div>
      </div>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="consent" required className="mt-1" />
        <span>
          Aceito receber e-mails sobre o preço desta peça. Uso o e-mail só para isso e posso
          cancelar a qualquer momento.{" "}
          <Link href="/privacidade" className="underline">
            Privacidade
          </Link>
        </span>
      </label>
      {state.error && (
        <p role="alert" className="text-error text-sm">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending} className="justify-self-start">
        {pending ? "Criando…" : "Criar alerta de preço"}
      </Button>
    </form>
  );
}
