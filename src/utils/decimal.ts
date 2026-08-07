import Decimal, { type DecimalSource } from "break_eternity.js";

export const decimal = (value: DecimalSource): Decimal => new Decimal(value);

export const formatDecimal = (value: DecimalSource): string => {
  const result = decimal(value);

  if (result.lt(1_000_000)) {
    return result.toFixed(0);
  }

  return result.toString();
};
