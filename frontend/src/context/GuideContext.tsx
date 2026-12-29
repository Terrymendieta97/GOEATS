import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { BookOpen, Play, X } from "lucide-react";
import { useAuth } from "./AuthContext";
import { getGuidePackForRole } from "../data/guides";
import type { GuidedTourDef, RoleGuidePack } from "../utils/tourTypes";
import {
  markTourCompleted,
  readGuideProgress,
  toggleChecklistItem,
  writeGuideProgress,
  type GuideProgress,
} from "../utils/tourStorage";
import { GuidedTour } from "../components/guide/GuidedTour";
import { GuideCenter } from "../components/guide/GuideCenter";

interface GuideContextValue {
  pack: RoleGuidePack | null;
  openCenter: () => void;
  closeCenter: () => void;
  startTour: (tourId?: string) => void;
}

const GuideContext = createContext<GuideContextValue>({
  pack: null,
  openCenter: () => undefined,
  closeCenter: () => undefined,
  startTour: () => undefined,
});

export const useGuide = () => useContext(GuideContext);

export const GuideProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const pack = useMemo(
    () => (isAuthenticated && user?.role ? getGuidePackForRole(user.role) : null),
    [isAuthenticated, user?.role]
  );

  const [progress, setProgress] = useState<GuideProgress>({
    completedTours: [],
    checkedItems: [],
    dismissedWelcome: true,
  });
  const [centerOpen, setCenterOpen] = useState(false);
  const [activeTour, setActiveTour] = useState<GuidedTourDef | null>(null);
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (!pack || !user) {
      setCenterOpen(false);
      setActiveTour(null);
      return;
    }
    setProgress(readGuideProgress(user.id, pack.role));
  }, [pack, user]);

  const persist = useCallback(
    (next: GuideProgress) => {
      setProgress(next);
      if (pack && user) writeGuideProgress(user.id, pack.role, next);
    },
    [pack, user]
  );

  const navigateForStep = useCallback(
    (route?: string) => {
      if (!route) return;
      const current = `${location.pathname}${location.search}`;
      if (current !== route) navigate(route);
    },
    [location.pathname, location.search, navigate]
  );

  const startTour = useCallback(
    (tourId?: string) => {
      if (!pack) return;
      const targetId = tourId ?? pack.defaultTourId;
      const found = pack.tours.find((t) => t.id === targetId) ?? pack.tours[0];
      if (!found) return;
      setCenterOpen(false);
      setActiveTour(found);
      setStepIndex(0);
      navigateForStep(found.steps[0]?.route);
    },
    [navigateForStep, pack]
  );

  const closeTour = useCallback(() => {
    if (activeTour) {
      persist({ ...progress, dismissedWelcome: true });
    }
    setActiveTour(null);
    setStepIndex(0);
  }, [activeTour, persist, progress]);

  const handleNext = useCallback(() => {
    if (!activeTour) return;
    if (stepIndex >= activeTour.steps.length - 1) {
      persist(markTourCompleted(progress, activeTour.id));
      setActiveTour(null);
      setStepIndex(0);
      return;
    }
    const nextIdx = stepIndex + 1;
    setStepIndex(nextIdx);
    navigateForStep(activeTour.steps[nextIdx]?.route);
  }, [activeTour, navigateForStep, persist, progress, stepIndex]);

  const handlePrev = useCallback(() => {
    if (!activeTour || stepIndex <= 0) return;
    const prevIdx = stepIndex - 1;
    setStepIndex(prevIdx);
    navigateForStep(activeTour.steps[prevIdx]?.route);
  }, [activeTour, navigateForStep, stepIndex]);

  const handleJump = useCallback(
    (index: number) => {
      if (!activeTour || index < 0 || index >= activeTour.steps.length) return;
      setStepIndex(index);
      navigateForStep(activeTour.steps[index]?.route);
    },
    [activeTour, navigateForStep]
  );

  const handleToggleCheck = useCallback(
    (itemId: string) => {
      persist(toggleChecklistItem(progress, itemId));
    },
    [persist, progress]
  );

  const dismissWelcome = useCallback(() => {
    persist({ ...progress, dismissedWelcome: true });
  }, [persist, progress]);

  // Show subtle first-time welcome prompt (only on private app screens, never on auth/payment return)
  const isNeutralPage =
    location.pathname.startsWith("/login") ||
    location.pathname.startsWith("/pago/") ||
    location.pathname.startsWith("/support");
  const showWelcome = Boolean(
    pack &&
      !isNeutralPage &&
      !progress.dismissedWelcome &&
      progress.completedTours.length === 0 &&
      !activeTour &&
      !centerOpen
  );

  return (
    <GuideContext.Provider
      value={{
        pack,
        openCenter: () => setCenterOpen(true),
        closeCenter: () => setCenterOpen(false),
        startTour,
      }}
    >
      {children}

      {showWelcome && pack && (
        <div className="gc-welcome-banner" role="region" aria-label="Guía rápida de bienvenida" data-testid="guide-welcome">
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <BookOpen size={18} color="#d92d20" aria-hidden="true" />
              <h3>{pack.welcomeTitle}</h3>
            </div>
            <button type="button" className="gt-close" onClick={dismissWelcome} aria-label="Cerrar sugerencia">
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <p>{pack.welcomeSubtitle}</p>
          <div className="gc-welcome-actions">
            <button type="button" className="gt-btn" onClick={dismissWelcome}>
              Más tarde
            </button>
            <button type="button" className="gt-btn is-primary" onClick={() => startTour(pack.defaultTourId)}>
              <Play size={14} aria-hidden="true" /> Ver guía rápida
            </button>
          </div>
        </div>
      )}

      {centerOpen && pack && (
        <GuideCenter
          pack={pack}
          progress={progress}
          onClose={() => setCenterOpen(false)}
          onStartTour={startTour}
          onToggleCheck={handleToggleCheck}
        />
      )}

      {activeTour && (
        <GuidedTour
          tour={activeTour}
          stepIndex={stepIndex}
          onPrev={handlePrev}
          onNext={handleNext}
          onJump={handleJump}
          onClose={closeTour}
        />
      )}
    </GuideContext.Provider>
  );
};
