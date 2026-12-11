"use client";

import { Switch as S } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

export function Switch({ className, ...props }: React.ComponentProps<typeof S.Root>) {
  return (
    <S.Root
      className={cn(
        "border-line bg-surface-2 data-[state=checked]:border-accent data-[state=checked]:bg-accent inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors",
        className,
      )}
      {...props}
    >
      <S.Thumb className="bg-foreground data-[state=checked]:bg-accent-foreground block size-4 translate-x-0.5 rounded-full transition-transform data-[state=checked]:translate-x-4" />
    </S.Root>
  );
}
