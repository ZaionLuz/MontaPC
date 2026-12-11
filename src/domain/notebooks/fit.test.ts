import { describe, expect, it } from "vitest";
import type { NotebookSpecs } from "@/domain/parts";
import { notebookFit, upgradeNotes } from "./fit";

const base: NotebookSpecs = {
  cpu: "i5",
  gpu: "RTX 4050",
  dedicatedGpu: true,
  ramGB: 16,
  ramType: "DDR5",
  ramUpgradeable: true,
  maxRamGB: 32,
  storageGB: 512,
  freeM2Slots: 1,
  screen: { sizeIn: 15.6, resolution: "1920x1080", refreshHz: 144, panel: "IPS" },
  weightKg: 2.1,
  batteryWh: 57,
  os: "Windows 11",
};
const nb = (o: Partial<NotebookSpecs>) => ({ ...base, ...o });

describe("notebookFit", () => {
  it("gamer completo serve para jogos", () => {
    expect(notebookFit(base, "jogos").level).toBe("ok");
  });
  it("sem GPU dedicada não serve para jogos", () => {
    const f = notebookFit(nb({ dedicatedGpu: false, gpu: "Iris Xe" }), "jogos");
    expect(f.level).toBe("error");
    expect(f.reasons[0]).toMatch(/dedicada/);
  });
  it("8 GB com upgrade é atenção; soldado é problema", () => {
    expect(notebookFit(nb({ ramGB: 8 }), "jogos").level).toBe("warn");
    expect(
      notebookFit(nb({ ramGB: 8, ramUpgradeable: false, maxRamGB: null }), "edicao").level,
    ).toBe("error");
  });
  it("tela 60 Hz é atenção para jogos", () => {
    expect(notebookFit(nb({ screen: { ...base.screen, refreshHz: 60 } }), "jogos").level).toBe(
      "warn",
    );
  });
  it("Apple M sem GPU dedicada não perde ponto na edição", () => {
    const mac = nb({
      dedicatedGpu: false,
      gpu: "Apple M2",
      ramGB: 16,
      ramUpgradeable: false,
      maxRamGB: null,
    });
    expect(notebookFit(mac, "edicao").level).toBe("ok");
  });
  it("peso decide o portátil", () => {
    expect(notebookFit(nb({ weightKg: 2.4 }), "portatil").level).toBe("error");
    expect(notebookFit(nb({ weightKg: 1.3, dedicatedGpu: false }), "portatil").level).toBe("ok");
    expect(notebookFit(nb({ weightKg: 2.4 }), "estudo").level).toBe("warn");
  });
  it("notas de upgrade", () => {
    expect(upgradeNotes(base)).toEqual([
      "RAM expansível até 32 GB.",
      "1 slot M.2 livre para outro SSD.",
    ]);
    expect(upgradeNotes(nb({ ramUpgradeable: false, freeM2Slots: 0 }))).toEqual([
      "RAM soldada: escolha já a quantidade certa.",
    ]);
  });
});
