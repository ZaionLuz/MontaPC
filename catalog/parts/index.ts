import type { PartInput } from "@/domain/parts";
import { cases } from "./cases";
import { coolers } from "./coolers";
import { cpus } from "./cpus";
import { gpus } from "./gpus";
import { motherboards } from "./motherboards";
import { notebooks } from "./notebooks";
import { psus } from "./psus";
import { ram } from "./ram";
import { storage } from "./storage";

/** Catálogo inicial (seed). Itens com dados a conferir estão em catalog/REVIEW.md. */
export const catalogParts: PartInput[] = [
  ...cpus,
  ...motherboards,
  ...ram,
  ...gpus,
  ...storage,
  ...psus,
  ...cases,
  ...coolers,
  ...notebooks,
];
