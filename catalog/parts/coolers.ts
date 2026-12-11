import type { Socket } from "@/domain/parts";
import { entries } from "./types";

/** Coolers com montagem LGA1700 servem no LGA1851 (mesma furação). */
const MODERN: Socket[] = ["AM4", "AM5", "LGA1700", "LGA1851"];

export const coolers = entries("COOLER", [
  {
    brand: "Thermalright",
    model: "Assassin X 120 Refined SE",
    specs: {
      kind: "AIR",
      sockets: MODERN,
      heightMm: 148,
      radiatorMm: null,
      tdpW: null,
      fans: 1,
      rgb: false,
    },
  },
  {
    brand: "DeepCool",
    model: "AK400",
    mpn: "R-AK400-BKNNMN-G-1",
    specs: {
      kind: "AIR",
      sockets: MODERN,
      heightMm: 155,
      radiatorMm: null,
      tdpW: 220,
      fans: 1,
      rgb: false,
    },
  },
  {
    brand: "Thermalright",
    model: "Peerless Assassin 120 SE",
    specs: {
      kind: "AIR",
      sockets: MODERN,
      heightMm: 155,
      radiatorMm: null,
      tdpW: null,
      fans: 2,
      rgb: false,
    },
  },
  {
    brand: "DeepCool",
    model: "AK620",
    mpn: "R-AK620-BKNNMT-G",
    specs: {
      kind: "AIR",
      sockets: MODERN,
      heightMm: 160,
      radiatorMm: null,
      tdpW: 260,
      fans: 2,
      rgb: false,
    },
  },
  {
    brand: "DeepCool",
    model: "LE520 240mm",
    specs: {
      kind: "AIO",
      sockets: MODERN,
      heightMm: null,
      radiatorMm: 240,
      tdpW: null,
      fans: 2,
      rgb: true,
    },
  },
  {
    brand: "Cooler Master",
    model: "MasterLiquid 240L Core ARGB",
    specs: {
      kind: "AIO",
      sockets: MODERN,
      heightMm: null,
      radiatorMm: 240,
      tdpW: null,
      fans: 2,
      rgb: true,
    },
  },
  {
    brand: "Arctic",
    model: "Liquid Freezer III 360",
    specs: {
      kind: "AIO",
      sockets: MODERN,
      heightMm: null,
      radiatorMm: 360,
      tdpW: null,
      fans: 3,
      rgb: false,
    },
  },
]);
