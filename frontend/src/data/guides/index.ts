import type { RoleGuidePack } from "../../utils/tourTypes";
import { encargadoGuide, restaurantOwnerGuide } from "./restaurantGuides";
import { cashierGuide, kitchenGuide, waiterGuide } from "./staffGuides";
import { customerGuide, driverGuide, superAdminGuide } from "./ecosystemGuides";

const BY_ROLE: Record<string, RoleGuidePack> = {
  RESTAURANT_OWNER: restaurantOwnerGuide,
  ENCARGADO: encargadoGuide,
  CAJERO: cashierGuide,
  PRODUCCION: kitchenGuide,
  MOZO: waiterGuide,
  MOTORIZADO: driverGuide,
  CUSTOMER: customerGuide,
  SUPER_ADMIN: superAdminGuide,
};

export function getGuidePackForRole(role: string): RoleGuidePack | null {
  return BY_ROLE[role] ?? null;
}

export const ALL_GUIDE_PACKS: RoleGuidePack[] = Object.values(BY_ROLE);
