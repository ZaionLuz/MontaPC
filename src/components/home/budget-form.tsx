import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { USES } from "@/domain/suggest/uses";

/** Formulário "tenho R$ X e quero Y": leva às sugestões por orçamento. */
export function BudgetForm({
  defaultBudget = 4000,
  defaultUse = "jogos-1080p",
}: {
  defaultBudget?: number;
  defaultUse?: string;
}) {
  return (
    <form
      action="/simples"
      className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center"
    >
      <label className="flex items-center gap-2 text-lg">
        Tenho R$
        <Input
          name="orcamento"
          inputMode="numeric"
          pattern="[0-9]*"
          defaultValue={defaultBudget}
          className="num h-11 w-32 text-lg"
          aria-label="Orçamento em reais"
          required
        />
      </label>
      <label className="flex items-center gap-2 text-lg">
        e quero
        <Select
          name="uso"
          defaultValue={defaultUse}
          className="h-11 w-auto text-base"
          aria-label="Uso principal"
        >
          {USES.map((u) => (
            <option key={u.id} value={u.id}>
              {u.label}
            </option>
          ))}
        </Select>
      </label>
      <Button type="submit" size="lg">
        Ver sugestões
      </Button>
    </form>
  );
}
