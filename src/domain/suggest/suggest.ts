import type { BuildSelection } from "../build";
import { checkBuild, estimatePower, type BuildParts } from "../compat";
import type { CatalogPart } from "../parts";
import { bestOffer, pixOf, type OfferSummary } from "../pricing";
import { cpuScore, gpuScore, igpuScore } from "./perf";
import type { UseId } from "./uses";

export type SuggestItem = CatalogPart & { offers: OfferSummary[] };
type Priced<T extends CatalogPart["type"]> = Extract<CatalogPart, { type: T }> & { price: number };

export type Suggestion = {
  id: "desempenho" | "equilibrada" | "economica";
  label: string;
  description: string;
  selection: BuildSelection;
  totalPixCents: number;
  /** Peças com quantidade, para exibir. */
  parts: { slug: string; label: string; name: string; quantity: number; pixCents: number }[];
  notes: string[];
};

export type SuggestResult =
  | { ok: true; suggestions: Suggestion[] }
  | { ok: false; reason: string; cheapestCents: number | null };

type Profile = {
  ramGB: number;
  storageGB: number;
  nvme: boolean;
  minGpu: number;
  allowIgpu: boolean;
  weights: { gpu: number; game: number; multi: number };
  /** Desempenho acima disso quase não melhora a experiência neste uso. */
  gpuCap: number;
  /** Evita gargalo: a CPU (jogos) precisa ter pelo menos esta fração do índice da GPU. */
  cpuPerGpu: number;
  minCpuGame: number;
};

const PROFILES: Record<UseId, Profile> = {
  "jogos-1080p": {
    ramGB: 16,
    storageGB: 1000,
    nvme: true,
    minGpu: 80,
    allowIgpu: false,
    weights: { gpu: 0.7, game: 0.3, multi: 0 },
    gpuCap: 200,
    cpuPerGpu: 0.5,
    minCpuGame: 70,
  },
  "jogos-1440p": {
    ramGB: 32,
    storageGB: 1000,
    nvme: true,
    minGpu: 130,
    allowIgpu: false,
    weights: { gpu: 0.8, game: 0.2, multi: 0 },
    gpuCap: 300,
    cpuPerGpu: 0.42,
    minCpuGame: 80,
  },
  edicao: {
    ramGB: 32,
    storageGB: 1000,
    nvme: true,
    minGpu: 80,
    allowIgpu: false,
    weights: { gpu: 0.3, game: 0, multi: 0.7 },
    gpuCap: 180,
    cpuPerGpu: 0,
    minCpuGame: 0,
  },
  estudo: {
    ramGB: 16,
    storageGB: 500,
    nvme: false,
    minGpu: 0,
    allowIgpu: true,
    weights: { gpu: 0.15, game: 0.25, multi: 0.6 },
    gpuCap: 60,
    cpuPerGpu: 0,
    minCpuGame: 0,
  },
};

const LABEL: Record<string, string> = {
  cpu: "Processador",
  motherboard: "Placa-mãe",
  ram: "Memória",
  gpu: "Placa de vídeo",
  storage: "Armazenamento",
  psu: "Fonte",
  case: "Gabinete",
  cooler: "Cooler",
};

function priced<T extends CatalogPart["type"]>(items: SuggestItem[], type: T): Priced<T>[] {
  return items
    .filter((i) => i.type === type)
    .flatMap((i) => {
      const o = bestOffer(i.offers);
      return o
        ? [{ ...(i as unknown as Extract<CatalogPart, { type: T }>), price: pixOf(o) } as Priced<T>]
        : [];
    })
    .sort((a, b) => a.price - b.price);
}

const noErrors = (b: BuildParts) => checkBuild(b).counts.error === 0;
const codesOf = (b: BuildParts) => new Set(checkBuild(b).issues.map((i) => i.code));

type Candidate = { parts: BuildParts; cost: number; score: number; warnings: number };

/**
 * Gera até 3 builds a partir do orçamento e do uso, só com regras e o preço atual:
 * melhor desempenho dentro do orçamento, equilibrada (~85% do orçamento) e a mais econômica
 * que ainda atende o uso. Sem IA.
 */
export function suggestBuilds(
  input: { budgetCents: number; use: UseId },
  items: SuggestItem[],
): SuggestResult {
  const prof = PROFILES[input.use];
  const cpus = priced(items, "CPU");
  const boards = priced(items, "MOTHERBOARD");
  const rams = priced(items, "RAM");
  const gpus = priced(items, "GPU");
  const drives = priced(items, "STORAGE");
  const psus = priced(items, "PSU");
  const cases = priced(items, "CASE");
  const coolers = priced(items, "COOLER");

  const drive = drives.find(
    (d) =>
      d.specs.capacityGB >= prof.storageGB &&
      (!prof.nvme || d.specs.kind === "NVME") &&
      d.specs.kind !== "HDD",
  );
  if (!drive)
    return { ok: false, reason: "Não há SSD em estoque que atenda este uso.", cheapestCents: null };

  // Plataforma por CPU: placa, memória e cooler mais baratos que funcionam sem pedir BIOS.
  type Platform = { parts: BuildParts; cost: number; cpu: Priced<"CPU"> };
  const platforms: Platform[] = [];
  for (const cpu of cpus) {
    const board = boards.find((b) => {
      const c = codesOf({ cpu, motherboard: b });
      return !c.has("cpu.socket") && !c.has("cpu.chipset") && !c.has("cpu.bios");
    });
    if (!board) continue;
    const ram = rams.find((r) => {
      const total = r.specs.modules * r.specs.moduleSizeGB;
      return (
        total >= prof.ramGB &&
        r.specs.modules >= 2 &&
        noErrors({ cpu, motherboard: board, ram: [{ part: r, quantity: 1 }] }) &&
        !codesOf({ cpu, motherboard: board, ram: [{ part: r, quantity: 1 }] }).has(
          "memory.speed-board",
        )
      );
    });
    if (!ram) continue;
    let cooler: Priced<"COOLER"> | undefined;
    if (!cpu.specs.includesCooler) {
      cooler = coolers.find(
        (c) =>
          c.specs.kind === "AIR" &&
          c.specs.sockets.includes(cpu.specs.socket) &&
          (c.specs.tdpW ?? 200) >= cpu.specs.tdpW,
      );
      if (!cooler) continue;
    }
    platforms.push({
      cpu,
      parts: {
        cpu,
        motherboard: board,
        ram: [{ part: ram, quantity: 1 }],
        storage: [{ part: drive, quantity: 1 }],
        ...(cooler ? { cooler } : {}),
      },
      cost: cpu.price + board.price + ram.price + drive.price + (cooler?.price ?? 0),
    });
  }

  const gpuOptions: (Priced<"GPU"> | null)[] = [
    ...gpus.filter((g) => gpuScore(g.specs) >= prof.minGpu),
  ];
  if (prof.allowIgpu) gpuOptions.unshift(null);

  const candidates: Candidate[] = [];
  for (const p of platforms) {
    const cs = cpuScore(p.cpu.model, p.cpu.specs);
    if (cs.game < prof.minCpuGame) continue;
    for (const gpu of gpuOptions) {
      if (!gpu && !p.cpu.specs.integratedGraphics) continue;
      if (gpu && cs.game < gpuScore(gpu.specs) * prof.cpuPerGpu) continue;
      const base: BuildParts = { ...p.parts, ...(gpu ? { gpu } : {}) };
      const { recommendedPsuW } = estimatePower(base);
      const psu = psus.find((x) => {
        if (x.specs.wattage < recommendedPsuW) return false;
        const c = codesOf({ ...base, psu: x });
        return noErrors({ ...base, psu: x }) && !c.has("power.16pin-adapter");
      });
      if (!psu) continue;
      const pcCase = cases.find(
        (c) =>
          noErrors({ ...base, psu, case: c }) &&
          c.specs.psuFormFactors.includes(psu.specs.formFactor),
      );
      if (!pcCase) continue;
      const parts: BuildParts = { ...base, psu, case: pcCase };
      const cost = p.cost + (gpu?.price ?? 0) + psu.price + pcCase.price;
      const g = Math.min(prof.gpuCap, gpu ? gpuScore(gpu.specs) : igpuScore(p.cpu.specs));
      const w = prof.weights;
      const warnings = checkBuild(parts).issues.filter(
        (i) => i.severity === "warning" && !i.missing,
      ).length;
      // Cada aviso (gargalo PCIe, memória limitada...) custa 6% de pontuação.
      const score = (w.gpu * g + w.game * cs.game + w.multi * cs.multi) * (1 - 0.06 * warnings);
      candidates.push({ parts, cost, score, warnings });
    }
  }

  if (candidates.length === 0) {
    return {
      ok: false,
      reason: "Não há peças em estoque suficientes para montar este PC agora.",
      cheapestCents: null,
    };
  }
  const within = (limit: number) => candidates.filter((c) => c.cost <= limit);
  const best = (list: Candidate[]) =>
    list.reduce<Candidate | null>(
      (a, c) => (!a || c.score > a.score || (c.score === a.score && c.cost < a.cost) ? c : a),
      null,
    );
  const cheapestOf = (list: Candidate[]) => list.reduce((a, c) => (c.cost < a.cost ? c : a));
  const cheapest = cheapestOf(candidates);

  if (cheapest.cost > input.budgetCents) {
    return {
      ok: false,
      reason: "O orçamento não cobre um PC que atenda bem este uso.",
      cheapestCents: cheapest.cost,
    };
  }

  const performance = best(within(input.budgetCents))!;
  const balanced = best(within(input.budgetCents * 0.85));
  // Mais em conta: prefere uma build sem avisos, se couber no orçamento.
  const clean = within(input.budgetCents).filter((c) => c.warnings === 0);
  const economic = clean.length ? cheapestOf(clean) : cheapest;

  const picks: [Suggestion["id"], Candidate | null][] = [
    ["equilibrada", balanced],
    ["desempenho", performance],
    ["economica", economic],
  ];
  const seen = new Set<string>();
  const suggestions: Suggestion[] = [];
  for (const [id, c] of picks) {
    if (!c) continue;
    const key = JSON.stringify(toSelection(c.parts));
    if (seen.has(key)) continue;
    seen.add(key);
    suggestions.push(describe(id, c, input.budgetCents));
  }
  return { ok: true, suggestions };
}

function toSelection(b: BuildParts): BuildSelection {
  return {
    ...(b.cpu ? { cpu: b.cpu.slug } : {}),
    ...(b.motherboard ? { motherboard: b.motherboard.slug } : {}),
    ...(b.gpu ? { gpu: b.gpu.slug } : {}),
    ...(b.psu ? { psu: b.psu.slug } : {}),
    ...(b.case ? { case: b.case.slug } : {}),
    ...(b.cooler ? { cooler: b.cooler.slug } : {}),
    ram: (b.ram ?? []).map((r) => ({ slug: r.part.slug, quantity: r.quantity })),
    storage: (b.storage ?? []).map((s) => ({ slug: s.part.slug, quantity: s.quantity })),
  };
}

const TEXT: Record<Suggestion["id"], { label: string; description: string }> = {
  desempenho: { label: "Mais desempenho", description: "O máximo que o orçamento compra hoje." },
  equilibrada: {
    label: "Equilibrada",
    description: "Quase o mesmo desempenho, gastando menos e deixando folga no orçamento.",
  },
  economica: {
    label: "Mais em conta",
    description: "O PC mais barato que ainda atende bem o uso escolhido.",
  },
};

function describe(id: Suggestion["id"], c: Candidate, budget: number): Suggestion {
  const b = c.parts as Required<Pick<BuildParts, "cpu" | "motherboard" | "psu" | "case">> &
    BuildParts;
  const price = (p: CatalogPart) => (p as unknown as { price: number }).price;
  const parts: Suggestion["parts"] = [];
  const push = (slot: string, p: CatalogPart | undefined, q = 1) =>
    p &&
    parts.push({
      slug: p.slug,
      label: LABEL[slot]!,
      name: `${p.brand} ${p.model}`,
      quantity: q,
      pixCents: price(p) * q,
    });
  push("cpu", b.cpu);
  push("motherboard", b.motherboard);
  b.ram?.forEach((r) => push("ram", r.part, r.quantity));
  push("gpu", b.gpu);
  b.storage?.forEach((s) => push("storage", s.part, s.quantity));
  push("psu", b.psu);
  push("case", b.case);
  push("cooler", b.cooler);

  const notes: string[] = [];
  const left = budget - c.cost;
  if (left > 0)
    notes.push(`Sobram ${Math.round(left / 100).toLocaleString("pt-BR")} reais do orçamento.`);
  if (!b.gpu)
    notes.push("Usa o vídeo integrado do processador; dá para colocar uma placa de vídeo depois.");
  if (b.cpu.specs.socket === "AM5")
    notes.push("Plataforma AM5: aceita processadores novos da AMD sem trocar a placa-mãe.");
  if (b.cpu.specs.includesCooler) notes.push("O processador já vem com cooler na caixa.");
  return { id, ...TEXT[id], selection: toSelection(c.parts), totalPixCents: c.cost, parts, notes };
}
