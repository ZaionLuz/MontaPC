"use client";

import { CheckIcon, CopyIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

/** Copia a lista ou manda no WhatsApp; links relativos viram absolutos no navegador. */
export function ShareList({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const full = () => text.replaceAll(": /ir/", `: ${window.location.origin}/ir/`);
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={async () => {
          await navigator.clipboard.writeText(full());
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
        {copied ? "Lista copiada" : "Copiar lista"}
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() =>
          window.open(`https://wa.me/?text=${encodeURIComponent(full())}`, "_blank", "noopener")
        }
      >
        Mandar no WhatsApp
      </Button>
    </div>
  );
}
