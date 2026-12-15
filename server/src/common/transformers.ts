import { ValueTransformer } from 'typeorm';

// NUMERIC(18,2) columns (money). The pg driver returns NUMERIC as a string ("37990000.00"),
// so no digit is ever lost; prices in VND fit easily in a JavaScript number, so we convert.
export const numericTransformer: ValueTransformer = {
  to: (value: number | null | undefined) => value,
  from: (value: string | null) => (value == null ? null : Number(value)),
};

export const jsonTransformer: ValueTransformer = {
  to: (value: unknown) => (value == null ? null : JSON.stringify(value)),
  from: (value: string | null) => (value == null ? null : JSON.parse(value)),
};
