import { Role } from "@prisma/client";
import { NextFunction, Request, Response, Router } from "express";
import { authMiddleware, getSessionUser } from "../../middlewares/auth";
import { authorize } from "../../middlewares/rbac";
import { tenantMiddleware } from "../../middlewares/tenant";
import {
  createAdminCoupon,
  createRestaurantCoupon,
  deleteAdminCoupon,
  deleteRestaurantCoupon,
  getAdminCoupons,
  getPublicRestaurantCoupons,
  getRestaurantCampaigns,
  getRestaurantCoupons,
  leaveCampaign,
  participateInCampaign,
  updateAdminCoupon,
  updateRestaurantCoupon,
  validateCouponEndpoint,
} from "./coupons.controller";

const router = Router();

async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    try {
      const user = await getSessionUser(authHeader.split(" ")[1]);
      if (user) req.user = user;
    } catch {
      // Guest request continues without user
    }
  }
  next();
}

// Public / optional-auth endpoints (storefront + cart + POS validation)
router.get("/public/:restaurantId", getPublicRestaurantCoupons);
// With an order it is the register asking: the place comes from the account, as in the rest of the staff routes
router.post(
  "/validate",
  optionalAuth,
  (req, res, next) => (req.user && req.body?.orderId ? tenantMiddleware(req, res, next) : next()),
  validateCouponEndpoint
);

// Restaurant owner / manager / cashier endpoints
router.get(
  "/mine",
  authMiddleware,
  authorize([Role.RESTAURANT_OWNER, Role.ENCARGADO, Role.CAJERO, Role.MOZO]),
  tenantMiddleware,
  getRestaurantCoupons
);
router.post(
  "/",
  authMiddleware,
  authorize([Role.RESTAURANT_OWNER, Role.ENCARGADO]),
  tenantMiddleware,
  createRestaurantCoupon
);
router.put(
  "/:id",
  authMiddleware,
  authorize([Role.RESTAURANT_OWNER, Role.ENCARGADO]),
  tenantMiddleware,
  updateRestaurantCoupon
);
router.delete(
  "/:id",
  authMiddleware,
  authorize([Role.RESTAURANT_OWNER, Role.ENCARGADO]),
  tenantMiddleware,
  deleteRestaurantCoupon
);

// SuperAdmin campaigns opt-in for restaurants
router.get(
  "/campaigns",
  authMiddleware,
  authorize([Role.RESTAURANT_OWNER, Role.ENCARGADO]),
  tenantMiddleware,
  getRestaurantCampaigns
);
router.post(
  "/campaigns/:id/participate",
  authMiddleware,
  authorize([Role.RESTAURANT_OWNER, Role.ENCARGADO]),
  tenantMiddleware,
  participateInCampaign
);
router.delete(
  "/campaigns/:id/participate",
  authMiddleware,
  authorize([Role.RESTAURANT_OWNER, Role.ENCARGADO]),
  tenantMiddleware,
  leaveCampaign
);

// SuperAdmin campaign management
router.get("/admin", authMiddleware, authorize([Role.SUPER_ADMIN]), getAdminCoupons);
router.post("/admin", authMiddleware, authorize([Role.SUPER_ADMIN]), createAdminCoupon);
router.put("/admin/:id", authMiddleware, authorize([Role.SUPER_ADMIN]), updateAdminCoupon);
router.delete("/admin/:id", authMiddleware, authorize([Role.SUPER_ADMIN]), deleteAdminCoupon);

export default router;
