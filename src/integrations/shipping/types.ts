export interface PackageInput {
  weightKg: number;
  widthCm: number;
  heightCm: number;
  lengthCm: number;
  insuranceCents: number;
}

export interface CarrierQuote {
  cents: number;
  days: [number, number];
  carrier: string;
}

/** Cotação de transportadora (Melhor Envio ou outra). */
export interface ShippingQuoter {
  quote(input: { fromCep: string; toCep: string; pkg: PackageInput }): Promise<CarrierQuote | null>;
}
