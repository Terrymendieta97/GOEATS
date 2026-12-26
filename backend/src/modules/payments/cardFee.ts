// Informational PayPhone commission calculation for Ecuador (5% + 15% IVA = 5.75%).
// By Ecuadorian law (Ley Orgánica de Defensa del Consumidor), no surcharge may be added
// to the customer for paying by card: the customer always pays the exact menu price,
// and the restaurant absorbs PayPhone's commission as an operating expense.

export const DEFAULT_PAYPHONE_COMMISSION = 5.75; // 5% PayPhone + 15% IVA in Ecuador
export const MAX_PAYPHONE_COMMISSION = 15;

export interface PayphoneNetBreakdown {
  chargeCents: number;
  commissionCents: number;
  netCents: number;
  chargeTotal: number;
  commissionAmount: number;
  netToRestaurant: number;
  commissionPercent: number;
}

export function clampCommissionPercent(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return 0;
  if (n > MAX_PAYPHONE_COMMISSION) return MAX_PAYPHONE_COMMISSION;
  return Math.round(n * 100) / 100;
}

export function calculatePayphoneNet(foodTotal: number, commissionPercent = DEFAULT_PAYPHONE_COMMISSION): PayphoneNetBreakdown {
  const chargeCents = Math.max(0, Math.round(foodTotal * 100));
  const pct = clampCommissionPercent(commissionPercent);
  const commissionCents = pct > 0 ? Math.round(chargeCents * (pct / 100)) : 0;
  const netCents = Math.max(0, chargeCents - commissionCents);
  return {
    chargeCents,
    commissionCents,
    netCents,
    chargeTotal: chargeCents / 100,
    commissionAmount: commissionCents / 100,
    netToRestaurant: netCents / 100,
    commissionPercent: pct,
  };
}
