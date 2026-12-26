import { resolveEffectiveTaxRate } from "./taxRate";

interface RestaurantSecrets {
  payphoneToken?: string | null;
  payphoneEnabled?: boolean | null;
  payphoneStoreId?: string | null;
  taxRate?: number | null;
  tempTaxRate?: number | null;
  tempTaxStartsAt?: Date | string | null;
  tempTaxEndsAt?: Date | string | null;
  issuer?: ({ firmaElectronica?: string | null; codigoSri?: string | null } & Record<string, unknown>) | null;
}

// Payment tokens and the SRI signature never leave the server
export function hideRestaurantSecrets<T extends RestaurantSecrets>(restaurant: T) {
  const { payphoneToken, issuer, ...publicData } = restaurant;
  const hasPayphoneToken = Boolean(payphoneToken);
  const hasPayphone = Boolean(publicData.payphoneEnabled && hasPayphoneToken && publicData.payphoneStoreId);
  const taxInfo =
    typeof publicData.taxRate === "number"
      ? resolveEffectiveTaxRate(publicData)
      : null;
  const taxExtra = taxInfo
    ? { effectiveTaxRate: taxInfo.effectiveTaxRate, isTempTaxActive: taxInfo.isTempTaxActive }
    : {};

  if (!issuer) {
    return { ...publicData, ...taxExtra, hasPayphoneToken, hasPayphone, issuer };
  }

  const { firmaElectronica, codigoSri, ...publicIssuer } = issuer;
  return {
    ...publicData,
    ...taxExtra,
    hasPayphoneToken,
    hasPayphone,
    issuer: { ...publicIssuer, hasSignature: Boolean(firmaElectronica && codigoSri) },
  };
}
