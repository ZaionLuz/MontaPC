import { describe, expect, it } from "vitest";
import { assignM2 } from "../m2-assignment";
import { board, codes, cpu, hdd, one, pcCase, sataSsd, ssd } from "../test/factories";
import { storageRule } from "./storage";

const twoSlotBoard = () =>
  board({
    sataPorts: 2,
    m2Slots: [
      {
        name: "M2_1",
        source: "CPU",
        interfaces: ["NVME"],
        pcieGen: 4,
        sizes: ["2280"],
        sataSharing: null,
      },
      {
        name: "M2_2",
        source: "CHIPSET",
        interfaces: ["NVME", "SATA"],
        pcieGen: 3,
        sizes: ["2280"],
        sataSharing: { ports: [2], when: "ANY" },
      },
    ],
  });

describe("armazenamento", () => {
  it("um NVMe num slot compatível não gera nada", () => {
    expect(storageRule({ motherboard: board(), storage: [one(ssd())] })).toEqual([]);
  });

  it("placa sem M.2 é erro", () => {
    const r = storageRule({ motherboard: board({ m2Slots: [] }), storage: [one(ssd())] });
    expect(codes(r)).toEqual(["storage.m2-none"]);
  });

  it("mais SSDs M.2 que slots é erro", () => {
    const r = storageRule({ motherboard: board(), storage: [one(ssd(), 2)] });
    expect(codes(r)).toEqual(["storage.m2-count"]);
  });

  it("NVMe em slot só SATA é erro claro", () => {
    const mb = board({
      m2Slots: [
        {
          name: "M2_1",
          source: "CHIPSET",
          interfaces: ["SATA"],
          pcieGen: null,
          sizes: ["2280"],
          sataSharing: null,
        },
      ],
    });
    const r = storageRule({ motherboard: mb, storage: [one(ssd())] });
    expect(codes(r)).toEqual(["storage.m2-incompatible"]);
  });

  it("M.2 SATA em slot só NVMe é erro", () => {
    const m2sata = ssd({ kind: "SATA_SSD", pcieGen: null });
    const r = storageRule({ motherboard: board(), storage: [one(m2sata)] });
    expect(codes(r)).toEqual(["storage.m2-incompatible"]);
    expect(r[0]!.hint).toContain("NVMe");
  });

  it("prefere o slot que não desativa SATA e avisa o compartilhamento quando os dois são usados", () => {
    const one1 = assignM2({ motherboard: twoSlotBoard(), storage: [one(ssd())] })!;
    expect(one1.placements[0]!.slot.name).toBe("M2_1");
    expect(one1.disabledSataPorts).toEqual([]);

    const r = storageRule({
      motherboard: twoSlotBoard(),
      storage: [one(ssd(), 2), one(sataSsd())],
    });
    expect(codes(r)).toEqual(expect.arrayContaining(["storage.sata-disabled", "storage.m2-slow"]));
    expect(r.find((i) => i.code === "storage.sata-disabled")!.severity).toBe("info");
  });

  it("falta de porta SATA por causa do M.2 é erro", () => {
    const r = storageRule({
      motherboard: twoSlotBoard(),
      storage: [one(ssd(), 2), one(sataSsd(), 2)],
    });
    expect(codes(r)).toEqual(expect.arrayContaining(["storage.sata-ports"]));
    expect(r.find((i) => i.code === "storage.sata-disabled")!.severity).toBe("warning");
  });

  it("SSD PCIe 4 em slot de CPU limitado a PCIe 3 avisa (Ryzen 5500)", () => {
    const r = storageRule({
      cpu: cpu({ pcieGen: 3 }),
      motherboard: board(),
      storage: [one(ssd())],
    });
    expect(codes(r)).toEqual(["storage.m2-slow"]);
    expect(r[0]!.message).toContain("processador");
  });

  it("baias do gabinete insuficientes geram aviso", () => {
    const r = storageRule({ case: pcCase({ bays35: 1, bays25: 0 }), storage: [one(hdd(), 2)] });
    expect(codes(r)).toEqual(["storage.bays"]);
  });
});
