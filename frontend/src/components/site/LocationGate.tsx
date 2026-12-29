import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ArrowRight, Check, LocateFixed, LogIn, Map, MapPin, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { saveDevicePlace } from "../../hooks/usePlace";
import { IS_APP } from "../../platform/app";
import { readPosition } from "../../platform/phone";
import type { Place } from "../../utils/nearby";
import { canShop, workPlace } from "../../utils/shopper";
import { searchStreets, streetName, type CityAnchor, type Street } from "../../utils/streetSearch";
import { useTerms } from "./useStore";
import { BrandLogo } from "../BrandLogo";
import { MapPicker } from "../MapPicker";
import { Photo } from "../Photo";
import { PlaceDialog } from "./PlaceBar";
import { REGISTER } from "./SiteChrome";
import "../../styles/site.css";
import "../../styles/location-gate.css";

// Center of Ecuador: never biased to a single city
const ECUADOR_CENTER = { lat: -1.45, lng: -78.6 };
const ROUGH_METERS = 500;

export const LocationGate: React.FC = () => {
  const { isAuthenticated, user, logout } = useAuth();
  const terms = useTerms();
  const activeCities: CityAnchor[] = terms?.activeCities ?? [];
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Street[]>([]);
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState<Place | null>(null);
  const [showMap, setShowMap] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const [locating, setLocating] = useState(false);
  const [notice, setNotice] = useState<{ text: string; bad?: boolean } | null>(null);
  const searchSeq = useRef(0);

  const work = workPlace(user?.role);
  const hasAccountPlaces = isAuthenticated && canShop(user?.role);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 3 || (picked && trimmed === picked.address)) {
      setResults([]);
      setSearching(false);
      return;
    }
    const seq = ++searchSeq.current;
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const found = await searchStreets(trimmed, picked ?? ECUADOR_CENTER, { activeCities });
        if (seq !== searchSeq.current) return;
        setResults(found);
        if (found.length === 0) {
          setNotice({ text: "No encontramos esa dirección. Prueba agregando tu ciudad o márcala en el mapa.", bad: true });
        } else {
          setNotice(null);
        }
      } catch {
        if (seq === searchSeq.current) {
          setResults([]);
          setNotice({ text: "No pudimos buscar calles ahora. Puedes marcar tu punto en el mapa.", bad: true });
        }
      } finally {
        if (seq === searchSeq.current) setSearching(false);
      }
    }, 320);
    return () => window.clearTimeout(timer);
  }, [query, picked, activeCities.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const chooseSuggestion = (street: Street) => {
    const next: Place = { lat: street.lat, lng: street.lng, address: street.label };
    setPicked(next);
    setQuery(street.label);
    setResults([]);
    setNotice(null);
  };

  const confirmPlace = (place: Place) => {
    saveDevicePlace(place);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (picked) {
      confirmPlace(picked);
      return;
    }
    if (results.length > 0) {
      const first = results[0];
      confirmPlace({ lat: first.lat, lng: first.lng, address: first.label });
      return;
    }
    const trimmed = query.trim();
    if (trimmed.length < 3) {
      setNotice({ text: "Escribe tu calle y ciudad, o elige un punto en el mapa.", bad: true });
      return;
    }
    setSearching(true);
    setNotice(null);
    try {
      const found = await searchStreets(trimmed, ECUADOR_CENTER, { activeCities });
      setResults(found);
      if (found.length === 1) {
        confirmPlace({ lat: found[0].lat, lng: found[0].lng, address: found[0].label });
      } else if (found.length > 1) {
        setNotice({ text: "Elige una de las direcciones sugeridas para ver los restaurantes de tu zona." });
      } else {
        setNotice({ text: "No encontramos esa dirección. Prueba agregando tu ciudad o usa el mapa.", bad: true });
        setShowMap(true);
      }
    } catch {
      setNotice({ text: "No pudimos buscar ahora. Marca tu punto en el mapa.", bad: true });
      setShowMap(true);
    } finally {
      setSearching(false);
    }
  };

  const handleLocate = async () => {
    setLocating(true);
    setNotice(null);
    try {
      const { coords } = await readPosition(true).catch(() => readPosition(false));
      if (coords.accuracy > ROUGH_METERS) {
        setShowMap(true);
        setNotice({
          text: "Tu aparato solo dio una zona aproximada y puede ser otra ciudad. Busca tu calle y ciudad, o toca tu puerta en el mapa.",
          bad: true,
        });
        return;
      }
      const label = await streetName(coords.latitude, coords.longitude);
      const next: Place = { lat: coords.latitude, lng: coords.longitude, address: label || "Tu ubicación actual" };
      setPicked(next);
      setQuery(next.address);
      setResults([]);
      confirmPlace(next);
    } catch {
      setNotice({ text: "No pudimos leer tu ubicación. Escribe tu calle y ciudad o márcala en el mapa.", bad: true });
      setShowMap(true);
    } finally {
      setLocating(false);
    }
  };

  return (
    <div className="st lg-page">
      <header className="st-header">
        <div className="st-wrap st-nav">
          <Link to="/" className="st-brand" aria-label="GoEats">
            <BrandLogo size={34} color="roja" />
          </Link>
          {!IS_APP && (
            <div className="lg-head-actions">
              {isAuthenticated ? (
                <>
                  {work && <Link to={work.to} className="lg-link-btn">{work.label}</Link>}
                  <button type="button" className="lg-link-btn" onClick={logout}>Cerrar sesión</button>
                </>
              ) : (
                <>
                  <Link to="/login" className="lg-link-btn">Iniciar sesión</Link>
                  <Link to={REGISTER.any} className="lg-pill-btn">Crear cuenta</Link>
                </>
              )}
            </div>
          )}
        </div>
      </header>

      <main id="contenido" className="lg-main">
        <section className="st-wrap lg-hero">
          <div className="lg-copy">
            <h1>
              La c<img className="st-mouth" src="/brand/boca-roja.png" alt="o" />mida que te gusta, a tu puerta
            </h1>
            <p className="lg-sub">
              {isAuthenticated && user?.name
                ? `Hola, ${user.name.split(" ")[0]}. Elige tu dirección para ver solo los restaurantes que entregan en tu zona.`
                : "Escribe tu dirección para ver únicamente los restaurantes que entregan cerca de ti."}
            </p>

            <form className="lg-form" onSubmit={handleSubmit} noValidate>
              <div className="lg-bar-wrap">
                <div className="lg-bar">
                  <MapPin size={21} className="lg-pin-ico" aria-hidden="true" />
                  <input
                    type="text"
                    className="lg-input"
                    value={query}
                    placeholder="Escribe tu calle y ciudad..."
                    aria-label="Dirección de entrega"
                    autoComplete="street-address"
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setPicked(null);
                      setNotice(null);
                    }}
                  />
                  {query && (
                    <button
                      type="button"
                      className="lg-clear"
                      aria-label="Borrar dirección"
                      onClick={() => {
                        setQuery("");
                        setPicked(null);
                        setResults([]);
                        setNotice(null);
                      }}
                    >
                      <X size={18} aria-hidden="true" />
                    </button>
                  )}
                  <button type="submit" className="lg-submit" disabled={locating}>
                    <span>Ver restaurantes</span>
                    <ArrowRight size={18} aria-hidden="true" />
                  </button>
                </div>

                {(results.length > 0 || searching) && (
                  <ul className="lg-suggestions" role="listbox" aria-label="Direcciones sugeridas">
                    {searching && results.length === 0 && <li className="lg-sug-loading">Buscando direcciones...</li>}
                    {results.map((street) => (
                      <li key={street.id}>
                        <button type="button" onClick={() => chooseSuggestion(street)}>
                          <MapPin size={16} aria-hidden="true" />
                          <span>{street.label}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </form>

            {notice && (
              <p className={`lg-notice${notice.bad ? " is-bad" : ""}`} role="status">
                {notice.bad && <AlertCircle size={16} aria-hidden="true" />}
                <span>{notice.text}</span>
              </p>
            )}

            <div className="lg-quick">
              <button type="button" className="lg-chip" disabled={locating} onClick={handleLocate}>
                <LocateFixed size={17} aria-hidden="true" />
                <span>{locating ? "Buscando ubicación..." : "Usar mi ubicación actual"}</span>
              </button>
              <button type="button" className="lg-chip" aria-haspopup="dialog" onClick={() => setShowMap(true)}>
                <Map size={17} aria-hidden="true" />
                <span>Elegir en el mapa</span>
              </button>
              {hasAccountPlaces && (
                <button type="button" className="lg-chip" onClick={() => setShowSaved(true)}>
                  <MapPin size={17} aria-hidden="true" />
                  <span>Mis direcciones guardadas</span>
                </button>
              )}
            </div>

            {!isAuthenticated && (
              <div className="lg-auth-card">
                <span>¿Ya tienes cuenta? Usa tus direcciones guardadas</span>
                <Link to="/login" className="lg-auth-cta">
                  <LogIn size={16} aria-hidden="true" />
                  <span>Iniciar sesión</span>
                </Link>
              </div>
            )}

            <ul className="lg-trust" aria-label="Ventajas de pedir en GoEats">
              <li><Check size={15} aria-hidden="true" /> Solo locales de tu zona</li>
              <li><Check size={15} aria-hidden="true" /> Efectivo o transferencia</li>
              <li><Check size={15} aria-hidden="true" /> Seguimiento en vivo</li>
            </ul>
          </div>

          <div className="lg-visual" aria-hidden="true">
            <Photo name="inicio-hamburguesa" alt="Bandeja con hamburguesas, papas y pollo crujiente" priority />
            <div className="lg-visual-badge">
              <span className="lg-badge-dot" />
              <div>
                <strong>Entrega directa a tu puerta</strong>
                <span>Mismo precio del local, seguimiento en tiempo real</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {!IS_APP && (
        <footer className="lg-footer">
          <div className="st-wrap lg-footer-links">
            <Link to="/para-restaurantes">Para restaurantes</Link>
            <Link to="/para-motorizados">Para motorizados</Link>
            <Link to="/plus">GoEats Plus</Link>
            <Link to="/privacidad">Privacidad</Link>
          </div>
        </footer>
      )}

      {showSaved && <PlaceDialog place={picked} onClose={() => setShowSaved(false)} />}
      {showMap && (
        <InteractiveMapModal
          initial={picked}
          activeCities={activeCities}
          initialCity={null}
          notice={notice}
          onPoint={() => setNotice(null)}
          onClose={() => setShowMap(false)}
          onConfirm={(place) => {
            setPicked(place);
            if (place.address) setQuery(place.address);
            setShowMap(false);
            confirmPlace(place);
          }}
        />
      )}
    </div>
  );
};

interface MapModalProps {
  initial: Place | null;
  activeCities: CityAnchor[];
  initialCity: CityAnchor | null;
  notice: { text: string; bad?: boolean } | null; // Why the map opened: the page is covered by it
  onPoint: () => void;
  onClose: () => void;
  onConfirm: (place: Place) => void;
}

const InteractiveMapModal: React.FC<MapModalProps> = ({ initial, activeCities, initialCity, notice, onPoint, onClose, onConfirm }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [point, setPoint] = useState<Place | null>(initial);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="lg-map-dialog"
      aria-labelledby="lg-map-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="lg-map-shell">
        <header className="lg-map-head">
          <div>
            <h2 id="lg-map-title">Toca tu ubicación en el mapa</h2>
            <p>Mueve el puntero de GoEats y haz clic en tu puerta, o busca tu calle arriba.</p>
          </div>
          <button type="button" className="lg-map-close" aria-label="Cerrar mapa" onClick={onClose}>
            <X size={22} aria-hidden="true" />
          </button>
        </header>

        {notice && (
          <p className={`lg-notice lg-map-notice${notice.bad ? " is-bad" : ""}`} role="status">
            {notice.bad && <AlertCircle size={16} aria-hidden="true" />}
            <span>{notice.text}</span>
          </p>
        )}

        <div className="lg-map-body">
          <MapPicker
            lat={point?.lat ?? null}
            lng={point?.lng ?? null}
            label="Aquí te entregamos"
            fullHeight
            brandCursor
            activeCities={activeCities}
            initialCity={initialCity}
            onSelect={(lat, lng, address = "") => {
              setPoint({ lat, lng, address });
              onPoint();
            }}
          />
        </div>

        <footer className="lg-map-foot">
          <div className="lg-map-picked">
            <MapPin size={18} aria-hidden="true" />
            <span>{point ? (point.address || "Punto marcado en el mapa") : "Aún no has marcado un punto"}</span>
          </div>
          <button type="button" className="lg-submit lg-map-go" disabled={!point} onClick={() => point && onConfirm(point)}>
            <span>Confirmar esta ubicación</span>
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </footer>
      </div>
    </dialog>
  );
};
