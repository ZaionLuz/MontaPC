"use client";

import { MinusIcon, PlusIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { BuildSelection } from "@/domain/build";
import type { Category, Issue, Severity } from "@/domain/compat";
import { specSummary } from "@/domain/parts";
import { bestOffer } from "@/domain/pricing";
import { cn } from "@/lib/utils";
import { CATEGORIES, type CategoryDef } from "./categories";
import { OfferPrice } from "./price";
import type { BuildView } from "./use-build";

type Status = Severity | "ok" | "empty" | "optional";

const RAIL: Record<Status, string> = {
  error: "bg-error",
  warning: "bg-warn",
  info: "bg-ok",
  ok: "bg-ok",
  empty: "bg-line",
  optional: "bg-line",
};

const ORDER: Severity[] = ["error", "warning", "info"];

function statusOf(slugs: string[], issues: Issue[], required: boolean): Status {
  if (slugs.length === 0) return required ? "empty" : "optional";
  const mine = issues.filter((i) => !i.missing && i.parts.some((p) => slugs.includes(p)));
  return ORDER.find((s) => mine.some((i) => i.severity === s)) ?? "ok";
}

export function SlotList({
  selection,
  view,
  readOnly = false,
  onChoose,
  onRemove,
  onQuantity,
}: {
  selection: BuildSelection;
  view: BuildView;
  readOnly?: boolean;
  onChoose?: (c: CategoryDef) => void;
  onRemove?: (c: CategoryDef, slug: string) => void;
  onQuantity?: (c: CategoryDef, slug: string, q: number) => void;
}) {
  return (
    <ol className="flex flex-col gap-2">
      {CATEGORIES.map((c) => {
        const entries = c.multi
          ? selection[c.slot]
          : selection[c.slot]
            ? [{ slug: selection[c.slot]!, quantity: 1 }]
            : [];
        const known = entries.filter((e) => view.bySlug.has(e.slug));
        const required = view.missing.includes(c.slot as Category);
        const status = statusOf(
          known.map((e) => e.slug),
          view.check.issues,
          required,
        );
        return (
          <li
            key={c.slot}
            className="border-line bg-surface relative overflow-hidden rounded-[var(--radius)] border"
            data-testid={`slot-${c.slot}`}
            data-status={status}
          >
            <span className={cn("absolute inset-y-0 left-0 w-1.5", RAIL[status])} aria-hidden />
            <div className="py-3 pr-4 pl-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold">{c.label}</h3>
                {status === "optional" && <span className="text-muted text-xs">opcional</span>}
                {!readOnly && known.length === 0 && (
                  <Button
                    size="sm"
                    variant={required ? "default" : "outline"}
                    onClick={() => onChoose?.(c)}
                  >
                    Escolher
                  </Button>
                )}
              </div>
              {known.map((e) => {
                const item = view.bySlug.get(e.slug)!;
                return (
                  <div key={e.slug} className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-start">
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px]">
                        {e.quantity > 1 && (
                          <span className="num font-semibold">{e.quantity}× </span>
                        )}
                        <Link
                          href={`/peca/${item.slug}`}
                          className="hover:underline"
                          target="_blank"
                        >
                          {item.brand} {item.model}
                        </Link>
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {specSummary(item)
                          .slice(0, 4)
                          .map((s) => (
                            <Badge key={s}>{s}</Badge>
                          ))}
                      </div>
                    </div>
                    <div className="flex items-start justify-between gap-3 sm:justify-end">
                      <OfferPrice offer={bestOffer(item.offers)} now={view.now} />
                      {!readOnly && (
                        <div className="flex items-center gap-1">
                          {c.multi && (
                            <>
                              <Button
                                size="icon-sm"
                                variant="ghost"
                                aria-label="Diminuir quantidade"
                                onClick={() => onQuantity?.(c, e.slug, e.quantity - 1)}
                              >
                                <MinusIcon />
                              </Button>
                              <Button
                                size="icon-sm"
                                variant="ghost"
                                aria-label="Aumentar quantidade"
                                onClick={() => onQuantity?.(c, e.slug, e.quantity + 1)}
                              >
                                <PlusIcon />
                              </Button>
                            </>
                          )}
                          <Button
                            size="icon-sm"
                            variant="danger"
                            aria-label={`Remover ${item.model}`}
                            onClick={() => onRemove?.(c, e.slug)}
                          >
                            <Trash2Icon />
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              {!readOnly && known.length > 0 && (
                <div className="mt-2 flex gap-2">
                  <Button size="sm" variant="subtle" onClick={() => onChoose?.(c)}>
                    {c.slot === "storage" ? "Adicionar outro" : "Trocar"}
                  </Button>
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
