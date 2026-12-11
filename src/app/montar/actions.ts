"use server";

import { createBuild } from "@/server/builds";

export type SaveBuildResult = { ok: true; code: string } | { ok: false; error: string };

export async function saveBuildAction(
  selection: unknown,
  meta: { name?: string; forkedFrom?: string | null },
): Promise<SaveBuildResult> {
  try {
    const { code } = await createBuild(selection, meta);
    return { ok: true, code };
  } catch (e) {
    console.error("[salvar build]", e);
    return { ok: false, error: "Não deu para salvar a build. Confira as peças e tente de novo." };
  }
}
