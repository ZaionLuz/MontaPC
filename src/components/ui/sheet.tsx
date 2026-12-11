"use client";

import { XIcon } from "lucide-react";
import { Dialog as D } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

export const Sheet = D.Root;
export const SheetTrigger = D.Trigger;
export const SheetClose = D.Close;

/** Painel lateral (desktop) ou de baixo (celular). */
export function SheetContent({
  className,
  children,
  side = "bottom",
  title,
  description,
  ...props
}: React.ComponentProps<typeof D.Content> & {
  side?: "bottom" | "right";
  title: string;
  description?: string;
}) {
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-40 bg-black/50" />
      <D.Content
        className={cn(
          "bg-background fixed z-50 flex flex-col shadow-2xl outline-none",
          side === "bottom" &&
            "border-line inset-x-0 bottom-0 max-h-[92dvh] rounded-t-2xl border-t",
          side === "right" && "border-line inset-y-0 right-0 w-full max-w-xl border-l",
          className,
        )}
        {...props}
      >
        <div className="border-line flex items-start justify-between gap-4 border-b px-5 py-4">
          <div>
            <D.Title className="wide text-lg font-semibold">{title}</D.Title>
            {description ? (
              <D.Description className="text-muted text-sm">{description}</D.Description>
            ) : (
              <D.Description className="sr-only">{title}</D.Description>
            )}
          </div>
          <D.Close className="hover:bg-surface-2 rounded-md p-2" aria-label="Fechar">
            <XIcon className="size-5" />
          </D.Close>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </D.Content>
    </D.Portal>
  );
}
