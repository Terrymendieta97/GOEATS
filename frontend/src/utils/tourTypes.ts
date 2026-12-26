export type GuideRole =
  | "RESTAURANT_OWNER"
  | "ENCARGADO"
  | "CAJERO"
  | "PRODUCCION"
  | "MOZO"
  | "MOTORIZADO"
  | "CUSTOMER"
  | "SUPER_ADMIN";

export interface TourStep {
  id: string;
  title: string;
  body: string;
  /** Optional CSS selector or data-tour attribute value (e.g. "settings-payments" -> [data-tour="settings-payments"]) */
  target?: string;
  /** Optional route to navigate to before showing this step (e.g. "/settings?tab=payments") */
  route?: string;
  tip?: string;
}

export interface GuidedTourDef {
  id: string;
  title: string;
  summary: string;
  duration: string;
  steps: TourStep[];
}

export interface ChecklistItemDef {
  id: string;
  title: string;
  detail: string;
  route?: string;
  tourId?: string;
}

export interface QuickFaqDef {
  id: string;
  question: string;
  answer: string;
  route?: string;
}

export interface RoleGuidePack {
  role: GuideRole;
  roleTitle: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  defaultTourId: string;
  checklist: ChecklistItemDef[];
  tours: GuidedTourDef[];
  faqs: QuickFaqDef[];
}
