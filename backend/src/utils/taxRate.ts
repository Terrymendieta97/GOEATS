// Ecuador SRI IVA rates (technical sheet table 17):
// 0% (no cobra IVA / RIMPE Negocio Popular), 5% (construcción/específicos),
// 8% (feriado turístico por decreto), 12% (histórico), 15% (tarifa general vigente).
export const VALID_TAX_RATES = [0, 5, 8, 12, 15] as const;

export interface RestaurantTaxConfig {
  taxRate?: number | null;
  tempTaxRate?: number | null;
  tempTaxStartsAt?: Date | string | null;
  tempTaxEndsAt?: Date | string | null;
}

export interface EffectiveTaxInfo {
  effectiveTaxRate: number;
  baseTaxRate: number;
  isTempTaxActive: boolean;
  tempTaxRate: number | null;
  tempTaxStartsAt: Date | null;
  tempTaxEndsAt: Date | null;
}

export function isValidTaxRate(value: unknown): value is (typeof VALID_TAX_RATES)[number] {
  return typeof value === "number" && (VALID_TAX_RATES as readonly number[]).includes(value);
}

const toDate = (v: Date | string | null | undefined): Date | null => {
  if (!v) return null;
  const d = v instanceof Date ? v : new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};

/**
 * Parses a YYYY-MM-DD date string in Ecuador local time (UTC-5, no DST).
 * start -> 00:00:00.000-05:00, end -> 23:59:59.999-05:00.
 */
export function parseEcuadorDateBoundary(value: unknown, boundary: "start" | "end"): Date | null {
  if (value === null || value === undefined || value === "") return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const str = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const suffix = boundary === "start" ? "T00:00:00.000-05:00" : "T23:59:59.999-05:00";
    const d = new Date(`${str}${suffix}`);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Resolves the live IVA rate for a restaurant at `now`.
 * If a temporary holiday rate (e.g. 8%) is configured and `now` is within [startsAt, endsAt],
 * returns that temporary rate; otherwise automatically reverts to the regular `taxRate`.
 */
export function resolveEffectiveTaxRate(config: RestaurantTaxConfig, now = new Date()): EffectiveTaxInfo {
  const baseTaxRate = typeof config.taxRate === "number" && Number.isFinite(config.taxRate) ? config.taxRate : 15;
  const tempTaxRate = typeof config.tempTaxRate === "number" && Number.isFinite(config.tempTaxRate) ? config.tempTaxRate : null;
  const tempTaxStartsAt = toDate(config.tempTaxStartsAt);
  const tempTaxEndsAt = toDate(config.tempTaxEndsAt);

  const isTempTaxActive =
    tempTaxRate !== null &&
    tempTaxStartsAt !== null &&
    tempTaxEndsAt !== null &&
    now.getTime() >= tempTaxStartsAt.getTime() &&
    now.getTime() <= tempTaxEndsAt.getTime();

  return {
    effectiveTaxRate: isTempTaxActive ? tempTaxRate : baseTaxRate,
    baseTaxRate,
    isTempTaxActive,
    tempTaxRate,
    tempTaxStartsAt,
    tempTaxEndsAt,
  };
}
