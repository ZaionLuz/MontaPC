"use client";

import { CheckIcon, CopyIcon, Share2Icon } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { saveBuildAction } from "@/app/montar/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { encodeSelection, type BuildSelection } from "@/domain/build";
import { formatBRL } from "@/domain/pricing";
import { CATEGORIES } from "./categories";
import { IssueList } from "./issue-list";
import { PowerGauge } from "./power-gauge";
import { StaleBadge } from "./price";
import type { BuildView } from "./use-build";

const STATUS_TEXT = {
  error: { text: "Tem peça incompatível", cls: "text-error" },
  warning: { text: "Compatível, com pontos de atenção", cls: "text-warn" },
  ok: { text: "Tudo compatível", cls: "text-ok" },
} as const;

export function Totals({ view }: { view: BuildView }) {
  const t = view.totals;
  return (
    <div>
      <p className="text-muted text-sm">Total no PIX</p>
      <p className="wide num text-4xl font-bold" data-testid="total-pix">
        {formatBRL(t.pixCents)}
      </p>
      {t.installments && t.installmentCents ? (
        <p className="num text-muted mt-1 text-sm">
          ou {formatBRL(t.priceCents)} em até {t.installments}x de {formatBRL(t.installmentCents)}
        </p>
      ) : null}
      <div className="text-muted mt-2 flex flex-wrap gap-2 text-xs">
        {t.missingPrice > 0 && <span>{t.missingPrice} peça(s) sem preço em estoque</span>}
        {t.stale > 0 && <StaleBadge />}
      </div>
    </div>
  );
}

export function CompatStatus({ view }: { view: BuildView }) {
  const empty = view.lines.length === 0;
  const s = STATUS_TEXT[view.check.status];
  return (
    <div>
      {empty ? (
        <p className="text-muted text-sm">Escolha as peças para checar a compatibilidade.</p>
      ) : (
        <p className={`font-semibold ${s.cls}`} data-testid="compat-status">
          {s.text}
        </p>
      )}
      {!empty && view.missing.length > 0 && (
        <p className="text-muted mt-1 text-sm" data-testid="missing">
          Falta escolher:{" "}
          {view.missing
            .map((m) => CATEGORIES.find((c) => c.slot === m)?.label.toLowerCase())
            .join(", ")}
          .
        </p>
      )}
      {view.check.issues.length > 0 && (
        <div className="mt-3">
          <IssueList issues={view.check.issues} />
        </div>
      )}
    </div>
  );
}

function SaveShare({
  selection,
  forkedFrom,
}: {
  selection: BuildSelection;
  forkedFrom?: string | null;
}) {
  const [name, setName] = useState("");
  const [code, setCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const url = code && typeof window !== "undefined" ? `${window.location.origin}/b/${code}` : null;

  if (url) {
    const wa = `https://wa.me/?text=${encodeURIComponent(`Olha a build que eu montei: ${url}`)}`;
    return (
      <div className="flex flex-col gap-2" data-testid="share-box">
        <p className="text-sm">Build salva. Este link mostra sempre os preços atualizados:</p>
        <Link
          href={`/b/${code}`}
          className="num text-accent truncate text-sm underline"
          data-testid="share-link"
        >
          {url}
        </Link>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await navigator.clipboard.writeText(url);
              setCopied(true);
            }}
          >
            {copied ? <CheckIcon /> : <CopyIcon />} {copied ? "Link copiado" : "Copiar link"}
          </Button>
          <Button variant="outline" size="sm" asChild>
            <a href={wa} target="_blank" rel="noopener noreferrer">
              <Share2Icon /> WhatsApp
            </a>
          </Button>
        </div>
      </div>
    );
  }
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const r = await saveBuildAction(selection, { name, forkedFrom });
          if (r.ok) setCode(r.code);
          else setError(r.error);
        });
      }}
    >
      <Input
        placeholder="Nome da build (opcional)"
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={80}
        aria-label="Nome da build"
      />
      <Button type="submit" disabled={pending}>
        {pending ? "Salvando…" : "Salvar e gerar link"}
      </Button>
      {error && <p className="text-error text-sm">{error}</p>}
    </form>
  );
}

export function BuildSummary({
  view,
  selection,
  forkedFrom,
  onClear,
}: {
  view: BuildView;
  selection: BuildSelection;
  forkedFrom?: string | null;
  onClear?: () => void;
}) {
  const empty = view.lines.length === 0;
  return (
    <div className="flex flex-col gap-6">
      <Totals view={view} />
      <PowerGauge power={view.power} psuWatts={view.parts.psu?.specs.wattage} />
      <CompatStatus view={view} />
      {!empty && (
        <div className="border-line flex flex-col gap-3 border-t pt-5">
          <Button asChild>
            <Link href={`/comprar?s=${encodeURIComponent(encodeSelection(selection))}`}>
              Ver onde comprar, com frete
            </Link>
          </Button>
          <SaveShare
            key={JSON.stringify(selection)}
            selection={selection}
            forkedFrom={forkedFrom}
          />
          {onClear && (
            <Button variant="ghost" size="sm" onClick={onClear}>
              Começar do zero
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
