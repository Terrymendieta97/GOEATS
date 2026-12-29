import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, ChevronUp, List, Minimize2, X } from "lucide-react";
import type { GuidedTourDef } from "../../utils/tourTypes";
import "./guide.css";

interface GuidedTourProps {
  tour: GuidedTourDef;
  stepIndex: number;
  onPrev: () => void;
  onNext: () => void;
  onJump: (index: number) => void;
  onClose: () => void;
}

interface BoxRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

function findTargetElement(target?: string): HTMLElement | null {
  if (!target) return null;
  const byAttr = document.querySelector(`[data-tour="${target}"]`);
  if (byAttr instanceof HTMLElement) return byAttr;
  try {
    const bySel = document.querySelector(target);
    return bySel instanceof HTMLElement ? bySel : null;
  } catch {
    return null;
  }
}

/**
 * Non-blocking interactive co-pilot assistant.
 * Never covers or blocks inputs: the user can fill forms, pick locations,
 * and click "Guardar cambios" live while stepping through sections & subsections.
 */
export const GuidedTour: React.FC<GuidedTourProps> = ({
  tour,
  stepIndex,
  onPrev,
  onNext,
  onJump,
  onClose,
}) => {
  const step = tour.steps[stepIndex];
  const [rect, setRect] = useState<BoxRect | null>(null);
  const [minimized, setMinimized] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const scrolledForStepRef = useRef<string | null>(null);

  useLayoutEffect(() => {
    let attempts = 0;
    let timer = 0;
    scrolledForStepRef.current = null;

    const measure = () => {
      const el = findTargetElement(step?.target);
      if (el) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          if (scrolledForStepRef.current !== step.id) {
            scrolledForStepRef.current = step.id;
            el.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
          }
          const pad = 6;
          const top = Math.max(4, r.top - pad);
          const left = Math.max(4, r.left - pad);
          const width = Math.min(window.innerWidth - 8, r.width + pad * 2);
          const height = Math.min(window.innerHeight - top - 8, r.height + pad * 2);
          setRect({ top, left, width, height: Math.max(24, height) });
          return;
        }
      }
      setRect(null);
      if (step?.target && attempts < 14) {
        attempts += 1;
        timer = window.setTimeout(measure, 180);
      }
    };

    measure();
    const updatePosition = () => {
      const el = findTargetElement(step?.target);
      if (!el) return setRect(null);
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0 || r.bottom < 0 || r.top > window.innerHeight) {
        return setRect(null);
      }
      const pad = 6;
      const top = Math.max(4, r.top - pad);
      const left = Math.max(4, r.left - pad);
      const width = Math.min(window.innerWidth - 8, r.width + pad * 2);
      const height = Math.min(window.innerHeight - top - 8, r.height + pad * 2);
      setRect({ top, left, width, height: Math.max(24, height) });
    };

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [step?.id, step?.target]);

  useEffect(() => {
    setListOpen(false);
  }, [stepIndex]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag && ["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!step) return null;

  const isLast = stepIndex === tour.steps.length - 1;
  const pct = Math.round(((stepIndex + 1) / tour.steps.length) * 100);

  if (minimized) {
    return (
      <div className="gt-pill-dock" role="region" aria-label="Guía minimizada" data-testid="guided-tour-pill">
        <button type="button" className="gt-pill-main" onClick={() => setMinimized(false)}>
          <BookOpen size={15} color="#d92d20" aria-hidden="true" />
          <span>
            <strong>Paso {stepIndex + 1}/{tour.steps.length}:</strong> {step.title}
          </span>
          <ChevronUp size={15} aria-hidden="true" />
        </button>
        <button type="button" className="gt-btn is-primary" style={{ padding: "6px 10px", fontSize: 12.5 }} onClick={onNext}>
          {isLast ? "Fin" : "Sig."} <ArrowRight size={13} aria-hidden="true" />
        </button>
        <button type="button" className="gt-close" onClick={onClose} aria-label="Cerrar guía">
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <>
      {/* Non-blocking highlight ring around the active section/field */}
      {rect && (
        <div
          className="gt-ring"
          style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }}
          aria-hidden="true"
        />
      )}

      {/* Non-blocking docked co-pilot card: user can freely fill fields & click Guardar */}
      <aside className="gt-dock" role="region" aria-label={`Guía interactiva: ${step.title}`} data-testid="guided-tour-card">
        <div className="gt-card-head">
          <button
            type="button"
            className="gt-step-pill is-clickable"
            onClick={() => setListOpen((v) => !v)}
            title="Ver todas las subsecciones de esta guía"
          >
            <List size={13} aria-hidden="true" />
            <span>
              Paso {stepIndex + 1} de {tour.steps.length}
            </span>
            {listOpen ? <ChevronUp size={13} aria-hidden="true" /> : <ChevronDown size={13} aria-hidden="true" />}
          </button>
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <button
              type="button"
              className="gt-close"
              onClick={() => setMinimized(true)}
              title="Minimizar para ver toda la pantalla"
              aria-label="Minimizar guía"
            >
              <Minimize2 size={16} aria-hidden="true" />
            </button>
            <button type="button" className="gt-close" onClick={onClose} title="Cerrar guía" aria-label="Cerrar guía">
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="gt-progress" aria-hidden="true">
          <span style={{ width: `${pct}%` }} />
        </div>

        {listOpen ? (
          <div className="gt-step-list">
            {tour.steps.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                className={`gt-step-row${idx === stepIndex ? " is-current" : ""}`}
                onClick={() => {
                  onJump(idx);
                  setListOpen(false);
                }}
              >
                <span className="gt-step-num">{idx + 1}</span>
                <span>{s.title}</span>
              </button>
            ))}
          </div>
        ) : (
          <>
            <h3 className="gt-title">{step.title}</h3>
            <p className="gt-body">{step.body}</p>
            {step.tip && (
              <p className="gt-tip">
                <strong>En vivo:</strong> {step.tip}
              </p>
            )}
          </>
        )}

        <div className="gt-foot">
          <span className="gt-live-badge">Puedes llenar y guardar ahora</span>
          <div style={{ display: "flex", gap: 8 }}>
            {stepIndex > 0 && (
              <button type="button" className="gt-btn" onClick={onPrev}>
                <ArrowLeft size={15} aria-hidden="true" /> Anterior
              </button>
            )}
            <button type="button" className="gt-btn is-primary" onClick={onNext} data-testid="guided-tour-next">
              {isLast ? (
                <>
                  <Check size={15} aria-hidden="true" /> Finalizar
                </>
              ) : (
                <>
                  Siguiente <ArrowRight size={15} aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
