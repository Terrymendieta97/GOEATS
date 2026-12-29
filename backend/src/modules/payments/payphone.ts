import { prisma } from "../../config/database";
import { decryptSecret } from "../../utils/secrets";
import { resolveEffectiveTaxRate } from "../../utils/taxRate";
import { simulatedPaymentsAllowed } from "../../utils/validation";

// PayPhone, "botón de pago por redirección" (docs.payphone.app/boton-de-pago-por-redireccion, read 24 Dec 2026).
// The card is written on the page of PayPhone: GoEats never sees it.
const API_URL = "https://pay.payphonetodoesposible.com";
const TIMEOUT_MS = 15000;
const APPROVED = 3;
const CANCELED = 2;

export interface Charge {
  clientTransactionId: string;
  amountCents: number;
  reference: string;
  returnUrl: string; // Page of the web that receives `id` and `clientTransactionId`
}

export type Confirmation =
  | { result: "paid"; clientTransactionId: string; amountCents: number; currency: string }
  | { result: "canceled"; clientTransactionId: string }
  | { result: "unknown"; message: string };

export interface PayGateway {
  demo: boolean;
  prepare(charge: Charge): Promise<string>; // Address of the payment page
  confirm(payphoneId: string, clientTransactionId: string): Promise<Confirmation>;
}

// Prices already include the VAT. Everything in whole cents, and the parts always add up to the total
export function splitTax(amountCents: number, taxRate: number) {
  if (!(taxRate > 0)) return { amount: amountCents, amountWithoutTax: amountCents, amountWithTax: 0, tax: 0 };
  const amountWithTax = Math.round(amountCents / (1 + taxRate / 100));
  return { amount: amountCents, amountWithoutTax: 0, amountWithTax, tax: amountCents - amountWithTax };
}

async function callWithToken(path: string, body: unknown, token: string) {
  const base = (process.env.PAYPHONE_API_URL || API_URL).replace(/\/+$/, "");
  const res = await fetch(base + path, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  // A failure of PayPhone itself is not an answer: it is asked again later
  if (res.status >= 500 || res.status === 429) throw new Error(`PayPhone answered ${res.status}`);
  return { ok: res.ok, json: (await res.json()) as Record<string, unknown> };
}

export function createPayphoneGateway(config: { token: string; storeId: string; taxRate?: number }): PayGateway {
  const rate = config.taxRate ?? Number(process.env.PAYPHONE_TAX_RATE ?? 15);
  return {
    demo: false,
    async prepare({ clientTransactionId, amountCents, reference, returnUrl }) {
      const { ok, json } = await callWithToken(
        "/api/button/Prepare",
        {
          ...splitTax(amountCents, rate),
          service: 0,
          tip: 0,
          currency: "USD",
          clientTransactionId,
          storeId: config.storeId,
          reference: reference.slice(0, 100),
          responseUrl: returnUrl,
          cancellationUrl: returnUrl,
          lang: "es",
        },
        config.token
      );
      const url = json.payWithCard ?? json.payWithPayPhone;
      if (!ok || typeof url !== "string" || !/^https?:\/\//.test(url)) {
        throw new Error(`PayPhone did not prepare the payment: ${json.errorCode ?? ""} ${json.message ?? ""}`);
      }
      return url;
    },
    async confirm(payphoneId, clientTransactionId) {
      const { ok, json } = await callWithToken(
        "/api/button/V2/Confirm",
        { id: Number(payphoneId), clientTxId: clientTransactionId },
        config.token
      );
      const answered = String(json.clientTransactionId ?? "");
      if (ok && Number(json.statusCode) === APPROVED) {
        return { result: "paid", clientTransactionId: answered, amountCents: Number(json.amount), currency: String(json.currency ?? "") };
      }
      if (ok && Number(json.statusCode) === CANCELED) return { result: "canceled", clientTransactionId: answered };
      return { result: "unknown", message: String(json.message ?? json.transactionStatus ?? "Sin respuesta clara") };
    },
  };
}

// Without an account of PayPhone, on this machine: a page of ours that says it charges nothing.
// Its numbers end in 1 (approved) or 2 (canceled)
const demo: PayGateway = {
  demo: true,
  async prepare({ clientTransactionId, amountCents, returnUrl }) {
    const params = new URLSearchParams({ clientTransactionId, amount: String(amountCents) });
    return `${returnUrl.replace(/\/pago\/payphone$/, "/pago/demostracion")}?${params}`;
  },
  async confirm(payphoneId, clientTransactionId) {
    if (payphoneId.endsWith("1")) return { result: "paid", clientTransactionId, amountCents: NaN, currency: "USD" };
    return { result: "canceled", clientTransactionId };
  },
};

// null: cards are off (GoEats platform account for Plus / Restaurant Plans)
export function getPayGateway(): PayGateway | null {
  if (process.env.PAYPHONE_TOKEN && process.env.PAYPHONE_STORE_ID) {
    return createPayphoneGateway({
      token: process.env.PAYPHONE_TOKEN,
      storeId: process.env.PAYPHONE_STORE_ID,
      taxRate: Number(process.env.PAYPHONE_TAX_RATE ?? 15),
    });
  }
  return simulatedPaymentsAllowed() && process.env.NODE_ENV !== "production" ? demo : null;
}

let cachedPlatformGateway: { at: number; value: PayGateway | null } | null = null;
const PLATFORM_PAY_TTL_MS = 15_000;

export function invalidatePlatformPayphoneCache() {
  cachedPlatformGateway = null;
}

/**
 * Loads GoEats platform PayPhone gateway from PlatformSetting (configured in SuperAdmin),
 * falling back to .env or local demo gateway in development.
 */
export async function getPlatformPayGatewayAsync(forceRefresh = false): Promise<PayGateway | null> {
  if (!forceRefresh && cachedPlatformGateway && Date.now() - cachedPlatformGateway.at < PLATFORM_PAY_TTL_MS) {
    return cachedPlatformGateway.value;
  }
  try {
    const row = await prisma.platformSetting.findUnique({
      where: { id: 1 },
      select: { payphoneEnabled: true, payphoneStoreId: true, payphoneToken: true },
    });
    if (row?.payphoneEnabled && row.payphoneStoreId && row.payphoneToken) {
      let token = "";
      try {
        token = decryptSecret(row.payphoneToken).trim();
      } catch {
        token = "";
      }
      if (token) {
        const gw =
          token.toUpperCase() === "DEMO" && simulatedPaymentsAllowed() && process.env.NODE_ENV !== "production"
            ? demo
            : createPayphoneGateway({
                token,
                storeId: row.payphoneStoreId.trim(),
                taxRate: Number(process.env.PAYPHONE_TAX_RATE ?? 15),
              });
        cachedPlatformGateway = { at: Date.now(), value: gw };
        return gw;
      }
    }
  } catch {
    // fallback to env
  }
  const fallback = getPayGateway();
  cachedPlatformGateway = { at: Date.now(), value: fallback };
  return fallback;
}

// Per-restaurant PayPhone gateway so customer food payments go directly to the restaurant's PayPhone Business account
export function getRestaurantPayGateway(restaurant: {
  payphoneEnabled?: boolean | null;
  payphoneToken?: string | null;
  payphoneStoreId?: string | null;
  taxRate?: number | null;
  tempTaxRate?: number | null;
  tempTaxStartsAt?: Date | string | null;
  tempTaxEndsAt?: Date | string | null;
}): PayGateway | null {
  if (!restaurant.payphoneEnabled) return null;
  const storeId = restaurant.payphoneStoreId?.trim() || "";
  if (!storeId || !restaurant.payphoneToken) return null;
  let token = "";
  try {
    token = decryptSecret(restaurant.payphoneToken).trim();
  } catch {
    return null;
  }
  if (!token) return null;
  if (token.toUpperCase() === "DEMO" && simulatedPaymentsAllowed() && process.env.NODE_ENV !== "production") {
    return demo;
  }
  return createPayphoneGateway({
    token,
    storeId,
    taxRate: resolveEffectiveTaxRate(restaurant).effectiveTaxRate,
  });
}
