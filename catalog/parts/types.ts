import type { PartInput, PartType } from "@/domain/parts";

/** Entrada de catálogo de um tipo específico (as specs são checadas pelo TypeScript e pelo zod). */
export type Entry<T extends PartType> = Omit<Extract<PartInput, { type: T }>, "type">;

export function entries<T extends PartType>(type: T, list: Entry<T>[]): PartInput[] {
  return list.map((e) => ({ ...e, type }) as PartInput);
}
