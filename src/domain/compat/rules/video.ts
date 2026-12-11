import { partName, type Rule } from "../types";

export const videoRule: Rule = ({ cpu, gpu, motherboard: mb }) => {
  if (!cpu || gpu) return [];
  const igpu = cpu.specs.integratedGraphics;
  if (!igpu) {
    return [
      {
        code: "video.none",
        severity: "error",
        missing: true,
        message: `O ${partName(cpu)} não tem vídeo integrado. Sem placa de vídeo o PC não mostra imagem.`,
        hint: "Adicione uma placa de vídeo ou escolha um processador com vídeo integrado (ex.: Ryzen com G, Intel sem F).",
        parts: [cpu.slug],
      },
    ];
  }
  if (mb && mb.specs.videoOutputs.length === 0) {
    return [
      {
        code: "video.board-outputs",
        severity: "warning",
        message: `A placa-mãe ${partName(mb)} não tem saída de vídeo, então o vídeo integrado do processador não pode ser usado.`,
        hint: "Adicione uma placa de vídeo.",
        parts: [cpu.slug, mb.slug],
      },
    ];
  }
  return [
    {
      code: "video.igpu",
      severity: "info",
      message: `Sem placa de vídeo, o PC vai usar o vídeo integrado (${igpu}): bom para estudo e escritório, fraco para jogos.`,
      parts: [cpu.slug],
    },
  ];
};
