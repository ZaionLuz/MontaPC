import { describe, expect, it } from "vitest";
import { parsePart, safeParsePart, slugify } from ".";

const cpu = {
  type: "CPU",
  brand: "AMD",
  model: "Ryzen 5 5600",
  specs: {
    socket: "AM4",
    generation: "ryzen-5000",
    cores: 6,
    threads: 12,
    baseClockGHz: 3.5,
    boostClockGHz: 4.4,
    tdpW: 65,
    maxPowerW: 88,
    integratedGraphics: null,
    memorySupport: [{ type: "DDR4", maxSpeedMTs: 3200 }],
    maxMemoryGB: 128,
    l3CacheMB: 32,
    pcieGen: 4,
    includesCooler: true,
  },
};

describe("slugify", () => {
  it("normaliza acentos, símbolos e espaços", () => {
    expect(slugify("Placa-mãe ASUS TUF B550M-Plus (Wi-Fi)")).toBe(
      "placa-mae-asus-tuf-b550m-plus-wi-fi",
    );
    expect(slugify("  Core i5-14400F  ")).toBe("core-i5-14400f");
    expect(slugify("HDD+SSD")).toBe("hdd-plus-ssd");
  });
});

describe("parsePart", () => {
  it("aceita uma CPU válida e gera o slug", () => {
    const p = parsePart(cpu);
    expect(p.slug).toBe("amd-ryzen-5-5600");
    expect(p.type).toBe("CPU");
  });

  it("mantém o slug informado", () => {
    expect(parsePart({ ...cpu, slug: "r5-5600" }).slug).toBe("r5-5600");
  });

  it("rejeita specs do tipo errado", () => {
    const r = safeParsePart({ ...cpu, type: "GPU" });
    expect(r.ok).toBe(false);
  });

  it("rejeita threads < cores com caminho legível", () => {
    const r = safeParsePart({ ...cpu, specs: { ...cpu.specs, threads: 4 } });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issues.join()).toContain("specs.threads");
  });

  it("rejeita soquete desconhecido", () => {
    expect(safeParsePart({ ...cpu, specs: { ...cpu.specs, socket: "LGA775" } }).ok).toBe(false);
  });

  it("exige pcieGen em SSD NVMe e proíbe em SATA", () => {
    const ssd = {
      type: "STORAGE",
      brand: "X",
      model: "Y",
      specs: {
        kind: "NVME",
        formFactor: "M.2-2280",
        pcieGen: null,
        capacityGB: 1000,
        seqReadMBs: 5000,
        seqWriteMBs: 4000,
        dram: false,
        tbw: 600,
      },
    };
    expect(safeParsePart(ssd).ok).toBe(false);
    expect(safeParsePart({ ...ssd, specs: { ...ssd.specs, pcieGen: 4 } }).ok).toBe(true);
    expect(
      safeParsePart({
        ...ssd,
        specs: { ...ssd.specs, kind: "SATA_SSD", formFactor: "2.5", pcieGen: 3 },
      }).ok,
    ).toBe(false);
  });

  it("exige altura em cooler a ar e radiador em AIO", () => {
    const air = {
      type: "COOLER",
      brand: "X",
      model: "Y",
      specs: {
        kind: "AIR",
        sockets: ["AM4"],
        heightMm: null,
        radiatorMm: null,
        tdpW: 150,
        fans: 1,
        rgb: false,
      },
    };
    expect(safeParsePart(air).ok).toBe(false);
    expect(safeParsePart({ ...air, specs: { ...air.specs, heightMm: 155 } }).ok).toBe(true);
    expect(safeParsePart({ ...air, specs: { ...air.specs, kind: "AIO" } }).ok).toBe(false);
  });
});
