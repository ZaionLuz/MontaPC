import { AlertTriangleIcon, InfoIcon, OctagonXIcon } from "lucide-react";
import type { Issue } from "@/domain/compat";
import { cn } from "@/lib/utils";

const STYLE = {
  error: { icon: OctagonXIcon, cls: "text-error", label: "Bloqueia" },
  warning: { icon: AlertTriangleIcon, cls: "text-warn", label: "Atenção" },
  info: { icon: InfoIcon, cls: "text-muted", label: "Informação" },
} as const;

export function IssueList({ issues, compact = false }: { issues: Issue[]; compact?: boolean }) {
  if (issues.length === 0) return null;
  return (
    <ul className={cn("flex flex-col", compact ? "gap-1.5" : "gap-3")}>
      {issues.map((i, idx) => {
        const s = STYLE[i.severity];
        return (
          <li key={`${i.code}-${idx}`} className="flex gap-2.5 text-sm">
            <s.icon className={cn("mt-0.5 size-4 shrink-0", s.cls)} aria-label={s.label} />
            <div>
              <p>{i.message}</p>
              {i.hint && !compact && <p className="text-muted mt-0.5">{i.hint}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
