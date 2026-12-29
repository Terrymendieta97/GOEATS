import { Role } from "@prisma/client";
import { NextFunction, Request, Response, Router } from "express";
import { announceAdmin } from "../../config/live";
import { prisma } from "../../config/database";
import { notifySaasOrder } from "../../config/realtime";
import { authMiddleware } from "../../middlewares/auth";
import { authorize, ownerOnly } from "../../middlewares/rbac";
import { tenantMiddleware } from "../../middlewares/tenant";
import { limitRequests } from "../../utils/rateLimit";
import { getReceiptError } from "../../utils/validation";
import { storeReceipt } from "../../services/imageStorage";
import { openCardPayment } from "../payments/payments.controller";
import { cancelMySaaSOrder } from "../saas/saas.controller";
import { FreeMode, isPlanKey, settingsError } from "./planRules";
import { getAllPlans, getMyPlan, getPlanSettings, giftDays, launchPromoOf, planNameOf, RESTAURANT_PLAN, savePlanSettings, setBranchPlanMode, syncPlanBranches, tierPriceOf } from "./restaurantPlan.service";
import { getMonthlyUsage, getPlanTiers, saveLaunchPromo, savePlanTiers, validateTiersInput } from "./usage.service";

const router = Router();
router.use(authMiddleware);

const OWNER = ownerOnly;
const ADMIN = authorize([Role.SUPER_ADMIN]);
const MAX_GIFT_DAYS = 365;
const run = (handler: (req: Request, res: Response) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) => handler(req, res).catch(next);
const limitPayments = limitRequests(20, 10 * 60 * 1000, "Demasiados intentos de pago. Espera unos minutos.", (req) => `${req.user?.userId ?? req.ip}`);

// Any person of the restaurant: whether it is suspended, to say it instead of showing errors
router.get("/status", (req, res) => res.json({ success: true, paused: !!req.user?.planPaused }));

// Live monthly usage for POS / Sales / Orders quota banner
router.get("/usage", tenantMiddleware, run(async (req, res) => {
  const restaurantId = req.restaurantId;
  if (!restaurantId) return res.status(400).json({ success: false, message: "Restaurant context is required" });
  const usage = await getMonthlyUsage(restaurantId);
  return res.json({ success: true, usage });
}));

router.get("/tiers", run(async (_req, res) => {
  const [tiers, settings] = await Promise.all([getPlanTiers(), getPlanSettings()]);
  return res.json({ success: true, tiers, launchPromo: launchPromoOf(settings) });
}));

router.get("/mine", OWNER, tenantMiddleware, run(async (req, res) => {
  const restaurantId = req.restaurantId ?? (req.user!.restaurantId as number);
  const place = await prisma.restaurant.findUnique({ where: { id: restaurantId }, select: { parentId: true } });
  await syncPlanBranches(req.app.get("io"), place?.parentId ?? restaurantId);
  return res.json({ success: true, ...(await getMyPlan(restaurantId)) });
}));

router.put("/branches/:branchId/mode", tenantMiddleware, run(async (req, res) => {
  const role = req.user?.role;
  if (role !== Role.RESTAURANT_OWNER && role !== Role.SUPER_ADMIN) {
    return res.status(403).json({ success: false, message: "Solo el dueño o el administrador pueden cambiar el modo de plan de una sucursal." });
  }
  const branchId = Number(req.params.branchId);
  if (!Number.isInteger(branchId)) return res.status(400).json({ success: false, message: "Sucursal no válida." });
  const branch = await prisma.restaurant.findUnique({ where: { id: branchId }, select: { id: true, parentId: true } });
  if (!branch?.parentId) return res.status(400).json({ success: false, message: "Ese local no es una sucursal." });
  if (role === Role.RESTAURANT_OWNER && branch.parentId !== req.user?.restaurantId) {
    return res.status(403).json({ success: false, message: "No puedes cambiar el plan de una sucursal de otro restaurante." });
  }
  const independent = req.body?.independentPlan === true;
  await setBranchPlanMode(req.app.get("io"), branchId, independent);
  return res.json({ success: true, ...(await getMyPlan(branchId)) });
}));

// The plan and its price of today. It answers the request itself when they cannot be bought
async function readPurchase(req: Request, res: Response) {
  const { plan, amount, planTierId } = req.body ?? {};
  const restaurantId = req.restaurantId ?? (req.user!.restaurantId as number);
  if (!isPlanKey(plan)) {
    res.status(400).json({ success: false, message: "Elige el plan mensual o el anual." });
    return null;
  }
  const place = await prisma.restaurant.findUnique({ where: { id: restaurantId }, select: { parentId: true } });
  await syncPlanBranches(req.app.get("io"), place?.parentId ?? restaurantId);
  const mine = await getMyPlan(restaurantId);
  const targetRestaurantId = mine.billingOwnerId;

  if (planTierId) {
    const tiers = await getPlanTiers();
    const chosen = tiers.find((t) => t.id === Number(planTierId) && t.isActive && !t.isFree);
    if (!chosen) {
      res.status(400).json({ success: false, message: "Elige un plan pago válido." });
      return null;
    }
    const settings = await getPlanSettings();
    const offer = tierPriceOf(chosen, settings, plan, mine.branches);
    if (Math.abs(Number(amount) - offer.amount) > 0.001) {
      res.status(409).json({ success: false, code: "PRICE_CHANGED", message: `El precio de este plan ahora es $${offer.amount.toFixed(2)}. Revísalo y paga otra vez.` });
      return null;
    }
    const label = `${chosen.name} (${plan === "ANNUAL" ? "anual" : "mensual"})`;
    return {
      type: RESTAURANT_PLAN as typeof RESTAURANT_PLAN,
      planName: label,
      planTierId: chosen.id,
      billingCycle: plan,
      amount: offer.amount,
      restaurantId: targetRestaurantId,
      branches: mine.branches,
    };
  }

  if (mine.status === "FREE" && !mine.endsAt) {
    res.status(409).json({ success: false, message: "Ahora GoEats es gratis para tu local. No tienes que pagar nada." });
    return null;
  }
  const offer = plan === "ANNUAL" ? mine.offer.annual : mine.offer.monthly;
  if (Math.abs(Number(amount) - offer.amount) > 0.001) {
    res.status(409).json({ success: false, code: "PRICE_CHANGED", message: `El precio de este plan ahora es $${offer.amount.toFixed(2)}. Revísalo y paga otra vez.` });
    return null;
  }
  return { type: RESTAURANT_PLAN as typeof RESTAURANT_PLAN, planName: planNameOf(plan), amount: offer.amount, restaurantId: targetRestaurantId, branches: mine.branches };
}

router.post("/pay", OWNER, tenantMiddleware, limitPayments, run(async (req, res) => {
  const purchase = await readPurchase(req, res);
  if (purchase) await openCardPayment(req, res, { ...purchase, reference: `GoEats: ${purchase.planName}` });
}));

router.post("/transfer", OWNER, tenantMiddleware, limitPayments, run(async (req, res) => {
  const receiptError = getReceiptError(req.body?.paymentReceipt);
  if (receiptError) return res.status(400).json({ success: false, message: receiptError });
  const purchase = await readPurchase(req, res);
  if (!purchase) return;
  // Subo el comprobante antes de abrir la transacción, para no tener la base esperando a Cloudinary.
  const receiptStored = await storeReceipt(req.body.paymentReceipt);
  const sent = await prisma.$transaction(async (tx) => {
    // One request at a time, also with two taps
    await tx.$queryRaw`SELECT "id" FROM "Restaurant" WHERE "id" = ${purchase.restaurantId} FOR UPDATE`;
    if (await tx.saaSOrder.count({ where: { restaurantId: purchase.restaurantId, type: RESTAURANT_PLAN, status: "PENDING" } })) return false;
    await tx.saaSOrder.create({ data: { ...purchase, userId: req.user!.userId, paymentMethod: "TRANSFER", paymentReceipt: receiptStored, status: "PENDING" } });
    return true;
  });
  if (!sent) return res.status(409).json({ success: false, message: "Ya tienes un pago en revisión. Espera la respuesta o cancélalo para enviar otro." });
  notifySaasOrder(req.app.get("io"), req.user!.userId);
  return res.status(201).json({ success: true });
}));

router.post("/payments/:id/cancel", OWNER, cancelMySaaSOrder);

router.get("/", ADMIN, run(async (_req, res) => res.json({ success: true, ...(await getAllPlans()) })));

router.put("/settings", announceAdmin("plans", "accounts"), ADMIN, run(async (req, res) => {
  const body = req.body ?? {};
  const now = await getPlanSettings();
  const error = settingsError(body, new Date(), { mode: now.restaurantFreeMode as FreeMode, until: now.restaurantFreeUntil });
  if (error) return res.status(400).json({ success: false, message: error });
  await savePlanSettings(req.app.get("io"), body);
  return res.json({ success: true });
}));

router.put("/tiers", announceAdmin("plans", "accounts"), ADMIN, run(async (req, res) => {
  const error = validateTiersInput(req.body?.tiers);
  if (error) return res.status(400).json({ success: false, message: error });
  await savePlanTiers(req.app.get("io"), req.body.tiers);
  return res.json({ success: true, tiers: await getPlanTiers() });
}));

router.put("/launch-promo", announceAdmin("plans", "accounts"), ADMIN, run(async (req, res) => {
  const { enabled, joinUntil, freeMonths, lowQuotaWarningAt, applyToExisting } = req.body ?? {};
  try {
    const result = await saveLaunchPromo(req.app.get("io"), {
      enabled: enabled === true,
      joinUntil: typeof joinUntil === "string" ? joinUntil : null,
      freeMonths: Number(freeMonths || 12),
      lowQuotaWarningAt: lowQuotaWarningAt !== undefined ? Number(lowQuotaWarningAt) : 10,
      applyToExisting: applyToExisting === true,
    });
    return res.json({ success: true, ...result, launchPromo: launchPromoOf(await getPlanSettings()) });
  } catch (err) {
    return res.status(400).json({ success: false, message: (err as Error).message });
  }
}));

router.post("/restaurants/:id/gift", announceAdmin("accounts"), ADMIN, run(async (req, res) => {
  const restaurantId = Number(req.params.id);
  const days = req.body?.days;
  if (!Number.isInteger(days) || days < 1 || days > MAX_GIFT_DAYS) return res.status(400).json({ success: false, message: `Escribe un número entero de días, de 1 a ${MAX_GIFT_DAYS}.` });
  const restaurant = Number.isInteger(restaurantId) ? await prisma.restaurant.findUnique({ where: { id: restaurantId }, select: { planStartedAt: true, planFreeUntil: true } }) : null;
  if (!restaurant) return res.status(404).json({ success: false, message: "No encontramos ese restaurante." });
  if (!restaurant.planStartedAt || !restaurant.planFreeUntil) return res.status(409).json({ success: false, message: "Este local ya es gratis y no tiene fecha de fin." });
  await giftDays(req.app.get("io"), req.user!.userId, restaurantId, days);
  return res.json({ success: true });
}));

export default router;
