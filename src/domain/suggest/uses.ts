export const USES = [
  { id: "jogos-1080p", label: "jogar em 1080p" },
  { id: "jogos-1440p", label: "jogar em 1440p" },
  { id: "edicao", label: "editar vídeo e foto" },
  { id: "estudo", label: "estudar e trabalhar" },
] as const;

export type UseId = (typeof USES)[number]["id"];
export const USE_IDS = USES.map((u) => u.id) as [UseId, ...UseId[]];
