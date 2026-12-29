import type { GuidedTourDef, QuickFaqDef, RoleGuidePack } from "./tourTypes";

export interface GuideProgress {
  completedTours: string[];
  checkedItems: string[];
  dismissedWelcome: boolean;
}

const EMPTY_PROGRESS: GuideProgress = {
  completedTours: [],
  checkedItems: [],
  dismissedWelcome: false,
};

const STORAGE_PREFIX = "goeats_guide_v1";

export function guideStorageKey(userId: number | string | null | undefined, role: string): string {
  return `${STORAGE_PREFIX}:${userId ?? "guest"}:${role}`;
}

export function readGuideProgress(
  userId: number | string | null | undefined,
  role: string,
  storage?: Pick<Storage, "getItem">
): GuideProgress {
  try {
    const store = storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
    const raw = store?.getItem(guideStorageKey(userId, role));
    if (!raw) return { ...EMPTY_PROGRESS };
    const parsed = JSON.parse(raw);
    return {
      completedTours: Array.isArray(parsed?.completedTours) ? parsed.completedTours.filter((x: unknown) => typeof x === "string") : [],
      checkedItems: Array.isArray(parsed?.checkedItems) ? parsed.checkedItems.filter((x: unknown) => typeof x === "string") : [],
      dismissedWelcome: Boolean(parsed?.dismissedWelcome),
    };
  } catch {
    return { ...EMPTY_PROGRESS };
  }
}

export function writeGuideProgress(
  userId: number | string | null | undefined,
  role: string,
  progress: GuideProgress,
  storage?: Pick<Storage, "setItem">
): void {
  try {
    const store = storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
    store?.setItem(guideStorageKey(userId, role), JSON.stringify(progress));
  } catch {
    // ignore quota/private-mode storage errors
  }
}

export function markTourCompleted(progress: GuideProgress, tourId: string): GuideProgress {
  if (progress.completedTours.includes(tourId)) {
    return { ...progress, dismissedWelcome: true };
  }
  return {
    ...progress,
    dismissedWelcome: true,
    completedTours: [...progress.completedTours, tourId],
  };
}

export function toggleChecklistItem(progress: GuideProgress, itemId: string): GuideProgress {
  const exists = progress.checkedItems.includes(itemId);
  return {
    ...progress,
    checkedItems: exists
      ? progress.checkedItems.filter((id) => id !== itemId)
      : [...progress.checkedItems, itemId],
  };
}

export function filterGuideContent(
  pack: RoleGuidePack,
  query: string
): { tours: GuidedTourDef[]; faqs: QuickFaqDef[] } {
  const q = query.trim().toLowerCase();
  if (!q) return { tours: pack.tours, faqs: pack.faqs };
  const tours = pack.tours.filter((t) =>
    [t.title, t.summary, ...t.steps.flatMap((s) => [s.title, s.body, s.tip ?? ""])]
      .join(" ")
      .toLowerCase()
      .includes(q)
  );
  const faqs = pack.faqs.filter((f) =>
    `${f.question} ${f.answer}`.toLowerCase().includes(q)
  );
  return { tours, faqs };
}
