import Link from "next/link";
import { BudgetForm } from "@/components/home/budget-form";
import { Button } from "@/components/ui/button";

const SAMPLE = [
  { label: "Processador", part: "Ryzen 5 5600", rail: "bg-ok", note: null },
  {
    label: "Memória RAM",
    part: "Fury Beast 16GB DDR4 3200",
    rail: "bg-warn",
    note: "Um pente só: a memória roda em canal único. Prefira 2x8 GB.",
  },
  {
    label: "Placa de vídeo",
    part: "RTX 5070 Ti 16G",
    rail: "bg-error",
    note: "A placa tem 303 mm e o gabinete aceita até 280 mm.",
  },
  { label: "Fonte", part: "650 W 80 Plus Bronze", rail: "bg-ok", note: null },
];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4">
      <section className="grid items-center gap-12 py-14 lg:grid-cols-[1.1fr_1fr] lg:py-24">
        <div>
          <h1 className="wide max-w-[14ch] text-4xl leading-[1.05] font-bold sm:text-6xl">
            Seu PC montado do jeito certo.
          </h1>
          <p className="text-muted mt-5 max-w-[52ch] text-lg">
            Você escolhe as peças. O MontaPC confere se tudo encaixa, calcula a fonte certa e mostra
            onde cada peça sai mais barata.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/montar">Montar meu PC</Link>
            </Button>
          </div>
          <div className="border-line mt-10 border-t pt-6">
            <p className="text-muted mb-3">Não sabe por onde começar?</p>
            <BudgetForm />
          </div>
        </div>

        <figure aria-label="Exemplo da checagem de compatibilidade" className="flex flex-col gap-2">
          {SAMPLE.map((s) => (
            <div
              key={s.label}
              className="border-line bg-surface relative overflow-hidden rounded-[var(--radius)] border py-3 pr-4 pl-5"
            >
              <span className={`absolute inset-y-0 left-0 w-1.5 ${s.rail}`} aria-hidden />
              <p className="text-muted text-sm">{s.label}</p>
              <p className="font-medium">{s.part}</p>
              {s.note && <p className="mt-1 text-sm">{s.note}</p>}
            </div>
          ))}
          <figcaption className="text-muted mt-2 text-sm">
            Vermelho bloqueia, âmbar pede atenção, verde está ok.
          </figcaption>
        </figure>
      </section>
    </main>
  );
}
