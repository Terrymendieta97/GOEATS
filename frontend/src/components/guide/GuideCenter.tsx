import React, { useMemo, useState } from "react";
import { ArrowRight, BookOpen, Check, ChevronDown, HelpCircle, Play, Search, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { RoleGuidePack } from "../../utils/tourTypes";
import { filterGuideContent, type GuideProgress } from "../../utils/tourStorage";
import "./guide.css";

interface GuideCenterProps {
  pack: RoleGuidePack;
  progress: GuideProgress;
  onClose: () => void;
  onStartTour: (tourId: string) => void;
  onToggleCheck: (itemId: string) => void;
}

export const GuideCenter: React.FC<GuideCenterProps> = ({
  pack,
  progress,
  onClose,
  onStartTour,
  onToggleCheck,
}) => {
  const navigate = useNavigate();
  const [tab, setTab] = useState<"tours" | "checklist" | "faqs">("tours");
  const [search, setSearch] = useState("");

  const { tours, faqs } = useMemo(() => filterGuideContent(pack, search), [pack, search]);
  const doneChecks = pack.checklist.filter((item) => progress.checkedItems.includes(item.id)).length;

  const openRoute = (route: string) => {
    onClose();
    navigate(route);
  };

  return (
    <div className="gc-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label={`Guía de ${pack.roleTitle}`} data-testid="guide-center">
      <aside className="gc-drawer" onClick={(e) => e.stopPropagation()}>
        <header className="gc-head">
          <div>
            <h2>Guía paso a paso · {pack.roleTitle}</h2>
            <p>{pack.welcomeSubtitle}</p>
          </div>
          <button type="button" className="gt-close" onClick={onClose} aria-label="Cerrar centro de guías">
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <nav className="gc-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === "tours"} className={`gc-tab${tab === "tours" ? " is-active" : ""}`} onClick={() => setTab("tours")}>
            Tutoriales ({pack.tours.length})
          </button>
          <button type="button" role="tab" aria-selected={tab === "checklist"} className={`gc-tab${tab === "checklist" ? " is-active" : ""}`} onClick={() => setTab("checklist")}>
            Primeros pasos ({doneChecks}/{pack.checklist.length})
          </button>
          <button type="button" role="tab" aria-selected={tab === "faqs"} className={`gc-tab${tab === "faqs" ? " is-active" : ""}`} onClick={() => setTab("faqs")}>
            Dudas rápidas ({pack.faqs.length})
          </button>
        </nav>

        {tab !== "checklist" && (
          <div className="gc-search-wrap">
            <label className="gc-search">
              <Search size={16} color="#71717a" aria-hidden="true" />
              <input
                type="search"
                placeholder="Buscar tema (IVA, PayPhone, factura, caja, PIN...)"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Buscar en las guías"
              />
            </label>
          </div>
        )}

        <div className="gc-body">
          {tab === "tours" && (
            <>
              {tours.length === 0 ? (
                <p style={{ color: "#71717a", fontSize: 14 }}>No encontramos tutoriales con ese texto. Prueba en Dudas rápidas.</p>
              ) : (
                tours.map((tour) => {
                  const done = progress.completedTours.includes(tour.id);
                  return (
                    <article key={tour.id} className="gc-card">
                      <div className="gc-card-top">
                        <h3>{tour.title}</h3>
                        {done && (
                          <span className="gc-done-badge">
                            <Check size={12} aria-hidden="true" /> Visto
                          </span>
                        )}
                      </div>
                      <p>{tour.summary}</p>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 4 }}>
                        <span className="gc-meta">
                          <BookOpen size={13} aria-hidden="true" /> {tour.steps.length} pasos · {tour.duration}
                        </span>
                        <button
                          type="button"
                          className={`gt-btn${done ? "" : " is-primary"}`}
                          data-testid={`start-tour-${tour.id}`}
                          onClick={() => onStartTour(tour.id)}
                        >
                          <Play size={14} aria-hidden="true" /> {done ? "Repetir tour" : "Iniciar tour"}
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </>
          )}

          {tab === "checklist" && (
            <>
              <div className="gt-progress" style={{ height: 6 }}>
                <span style={{ width: `${pack.checklist.length ? Math.round((doneChecks / pack.checklist.length) * 100) : 0}%` }} />
              </div>
              {pack.checklist.map((item) => {
                const checked = progress.checkedItems.includes(item.id);
                return (
                  <div key={item.id} className={`gc-check-row${checked ? " is-done" : ""}`}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleCheck(item.id)}
                      aria-label={item.title}
                    />
                    <div className="gc-check-text">
                      <strong>{item.title}</strong>
                      <span>{item.detail}</span>
                      <div style={{ display: "flex", gap: 8, marginTop: 6, flexWrap: "wrap" }}>
                        {item.tourId && (
                          <button type="button" className="gt-btn" style={{ padding: "5px 10px", fontSize: 12 }} onClick={() => onStartTour(item.tourId!)}>
                            <Play size={12} aria-hidden="true" /> Ver guía
                          </button>
                        )}
                        {item.route && (
                          <button type="button" className="gt-btn" style={{ padding: "5px 10px", fontSize: 12 }} onClick={() => openRoute(item.route!)}>
                            Ir ahora <ArrowRight size={12} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </>
          )}

          {tab === "faqs" && (
            <>
              {faqs.length === 0 ? (
                <p style={{ color: "#71717a", fontSize: 14 }}>No encontramos respuestas con ese texto.</p>
              ) : (
                faqs.map((faq) => (
                  <details key={faq.id} className="gc-faq">
                    <summary>
                      <span>{faq.question}</span>
                      <ChevronDown size={16} aria-hidden="true" />
                    </summary>
                    <div className="gc-faq-body">
                      <p style={{ margin: 0 }}>{faq.answer}</p>
                      {faq.route && (
                        <button
                          type="button"
                          className="gt-btn"
                          style={{ marginTop: 10, padding: "5px 10px", fontSize: 12.5 }}
                          onClick={() => openRoute(faq.route!)}
                        >
                          Abrir sección <ArrowRight size={12} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </details>
                ))
              )}
            </>
          )}
        </div>

        <footer className="gc-foot">
          <span>¿Aún necesitas ayuda humana?</span>
          <button type="button" className="gt-btn" onClick={() => openRoute("/support")}>
            <HelpCircle size={14} aria-hidden="true" /> Ir a Soporte
          </button>
        </footer>
      </aside>
    </div>
  );
};
