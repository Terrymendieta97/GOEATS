// Streets & intersections of Ecuador from OpenStreetMap: Photon, Nominatim and Overpass fallback

export interface Street {
  id: string;
  lat: number;
  lng: number;
  label: string;
  isStreet?: boolean;
  isPlace?: boolean;
  isIntersection?: boolean;
}

export interface CityAnchor {
  name: string;
  lat: number;
  lng: number;
}

export interface SearchOptions {
  city?: string | null;
  activeCities?: CityAnchor[];
}

interface Point {
  lat: number;
  lng: number;
}

interface PhotonFeature {
  geometry: { coordinates: [number, number] };
  properties: Record<string, string | undefined>;
}

const MAX_RESULTS = 6;
const INTERSECTION_MAX_METERS = 550;
const CITY_RADIUS_METERS = 25_000;
const FETCH_TIMEOUT_MS = 3500;
const CACHE = new Map<string, { at: number; items: Street[] }>();
const CACHE_TTL_MS = 5 * 60 * 1000;

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

const expand = (text: string) =>
  text
    .replace(/\bC(?:lle)?\.\s*/gi, "Calle ")
    .replace(/\bAvd?a?\.\s*/gi, "Avenida ")
    .replace(/\bSta\.\s*/gi, "Santa ")
    .replace(/\bSto\.\s*/gi, "Santo ")
    .replace(/\bPje\.\s*/gi, "Pasaje ")
    .replace(/\bCdla\.\s*/gi, "Ciudadela ")
    .replace(/\bUrb\.\s*/gi, "Urbanización ")
    .replace(/\bBo?\.\s*/gi, "Barrio ")
    .replace(/[#°º]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const join = (parts: (string | undefined)[]) => [...new Set(parts.filter(Boolean))].join(", ");

/**
 * Parses Ecuadorian intersection queries such as:
 * - "10 de agosto y 24 de mayo"
 * - "10 de agosto y 24 de mayo, Loja"
 * - "Bolívar con Rocafuerte"
 * - "Av. Amazonas & Naciones Unidas, Quito"
 */
export function parseIntersectionQuery(raw: string): { streetA: string; streetB: string; city: string | null } | null {
  const cleaned = expand(raw);
  const commaParts = cleaned.split(",").map((p) => p.trim()).filter(Boolean);
  const main = commaParts[0] ?? "";
  const city = commaParts.length > 1 ? commaParts[commaParts.length - 1] : null;
  const match = main.match(/^(.{2,}?)\s+(?:y|e|con|&|\/)\s+(.{2,})$/i);
  if (!match) return null;
  const streetA = match[1].trim();
  const streetB = match[2].trim();
  if (streetA.length < 2 || streetB.length < 2) return null;
  return { streetA, streetB, city };
}

/** Approximate distance in meters between two WGS84 coordinates */
export function metersBetween(a: Point, b: Point): number {
  const dLat = (b.lat - a.lat) * 111_320;
  const dLng = (b.lng - a.lng) * 111_320 * Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180));
  return Math.hypot(dLat, dLng);
}

const STOP_WORDS = new Set(["de", "del", "la", "las", "el", "los", "y", "e", "calle", "avenida", "av", "pasaje", "barrio"]);
const keyTokens = (street: string) =>
  norm(street)
    .split(/[\s,.-]+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));

const matchesStreet = (candidate: Street, wanted?: string | null) => {
  if (!wanted) return true;
  if (candidate.isStreet === false) return false;
  const tokens = keyTokens(wanted);
  if (tokens.length === 0) return true;
  const label = norm(candidate.label.split(",")[0] ?? candidate.label);
  return tokens.every((t) => label.includes(t));
};

/** Pairs candidate segments of streetA and streetB that meet within INTERSECTION_MAX_METERS */
export function pairIntersections(
  listA: Street[],
  listB: Street[],
  cityHint?: string | null,
  wantedA?: string | null,
  wantedB?: string | null
): Street[] {
  const validA = listA.filter((a) => matchesStreet(a, wantedA));
  const validB = listB.filter((b) => matchesStreet(b, wantedB));
  const pairs: Array<{ street: Street; dist: number }> = [];
  for (const a of validA) {
    for (const b of validB) {
      const dist = metersBetween(a, b);
      if (dist > INTERSECTION_MAX_METERS) continue;
      const nameA = a.label.split(",")[0]?.trim() || a.label;
      const nameB = b.label.split(",")[0]?.trim() || b.label;
      if (norm(nameA) === norm(nameB)) continue;
      const city = cityHint || a.label.split(",").slice(-1)[0]?.trim() || b.label.split(",").slice(-1)[0]?.trim() || "";
      const label = city && norm(city) !== norm(nameA) && norm(city) !== norm(nameB)
        ? `${nameA} y ${nameB}, ${city}`
        : `${nameA} y ${nameB}`;
      pairs.push({
        dist,
        street: {
          id: `ix-${a.id}-${b.id}`,
          lat: Number(((a.lat + b.lat) / 2).toFixed(6)),
          lng: Number(((a.lng + b.lng) / 2).toFixed(6)),
          label,
          isStreet: true,
          isIntersection: true,
        },
      });
    }
  }
  const seen = new Set<string>();
  return pairs
    .sort((x, y) => x.dist - y.dist)
    .map((p) => p.street)
    .filter((s) => {
      const key = norm(s.label);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

const getJson = async (url: string, init?: RequestInit) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      ...init,
      signal: init?.signal ?? controller.signal,
      headers: { "Accept-Language": "es", ...(init?.headers ?? {}) },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  } finally {
    clearTimeout(timer);
  }
};

const photon = async (text: string, near: Point, biasScale = 0.2): Promise<Street[]> => {
  const data: { features?: PhotonFeature[] } = await getJson(
    `https://photon.komoot.io/api/?q=${encodeURIComponent(text)}&lat=${near.lat}&lon=${near.lng}&limit=20&zoom=14&location_bias_scale=${biasScale}`
  );
  return (data.features ?? [])
    .filter((item) => item.properties.countrycode === "EC")
    .map(({ geometry, properties: p }) => ({
      id: `p${p.osm_type}${p.osm_id}`,
      lat: geometry.coordinates[1],
      lng: geometry.coordinates[0],
      isStreet: p.osm_key === "highway",
      isPlace: p.osm_key === "place" || p.osm_key === "boundary",
      label: join([p.name, p.street, p.district, p.city ?? p.county]),
    }));
};

const nominatim = async (text: string, near: Point): Promise<Street[]> => {
  const box = [near.lng - 0.12, near.lat + 0.12, near.lng + 0.12, near.lat - 0.12].join(",");
  const data: { place_id: number; lat: string; lon: string; display_name: string }[] = await getJson(
    `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(text)}&viewbox=${box}&countrycodes=ec&limit=${MAX_RESULTS}`
  );
  return data.map((item) => ({
    id: `n${item.place_id}`,
    lat: Number(item.lat),
    lng: Number(item.lon),
    label: item.display_name.split(", ").slice(0, 3).join(", "),
  }));
};

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Exact OpenStreetMap node intersection fallback via Overpass API within 12 km of a city center */
async function overpassIntersection(streetA: string, streetB: string, anchor: CityAnchor): Promise<Street[]> {
  try {
    const rxA = escapeRegex(streetA.replace(/^(calle|avenida)\s+/i, "").trim());
    const rxB = escapeRegex(streetB.replace(/^(calle|avenida)\s+/i, "").trim());
    const q = `[out:json][timeout:6];way["highway"]["name"~"${rxA}",i](around:12000,${anchor.lat},${anchor.lng})->.a;way["highway"]["name"~"${rxB}",i](around:12000,${anchor.lat},${anchor.lng})->.b;node(w.a)(w.b);out 3;`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    try {
      const data: { elements?: Array<{ id: number; lat: number; lon: number }> } = await getJson(
        "https://overpass-api.de/api/interpreter",
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: `data=${encodeURIComponent(q)}`,
          signal: controller.signal,
        }
      );
      const nodes = data.elements ?? [];
      if (nodes.length === 0) return [];
      const first = nodes[0];
      return [
        {
          id: `ov-${first.id}`,
          lat: first.lat,
          lng: first.lon,
          label: `${streetA} y ${streetB}, ${anchor.name}`,
          isStreet: true,
          isIntersection: true,
        },
      ];
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return [];
  }
}

async function resolveCityAnchor(cityName: string, activeCities: CityAnchor[], near: Point): Promise<CityAnchor | null> {
  const key = norm(cityName);
  const known = activeCities.find((c) => norm(c.name) === key || norm(c.name).includes(key));
  if (known) return known;
  try {
    const found = await photon(cityName, near, 0.05);
    const place = found.find((f) => f.isPlace) ?? found[0];
    if (place) return { name: place.label.split(",")[0] || cityName, lat: place.lat, lng: place.lng };
  } catch {
    // Ignore
  }
  return null;
}

async function searchIntersectionInAnchor(streetA: string, streetB: string, anchor: CityAnchor): Promise<Street[]> {
  const [resA, resB] = await Promise.all([
    photon(`${streetA} ${anchor.name}`, anchor, 0.5).catch(() => [] as Street[]),
    photon(`${streetB} ${anchor.name}`, anchor, 0.5).catch(() => [] as Street[]),
  ]);
  const inCity = (s: Street) => !anchor.name || metersBetween(s, anchor) <= CITY_RADIUS_METERS;
  const paired = pairIntersections(resA.filter(inCity), resB.filter(inCity), anchor.name, streetA, streetB);
  if (paired.length > 0) return paired.slice(0, 2);
  return overpassIntersection(streetA, streetB, anchor);
}

/** City of GoEats at the end of what was typed: "Bolívar Loja". "Avenida Quito" is only a street */
export function cityInText(text: string, cities: CityAnchor[]): string | null {
  const typed = norm(text);
  const city = cities.find((c) => typed.endsWith(` ${norm(c.name)}`));
  return city && keyTokens(typed.slice(0, -norm(city.name).length)).length > 0 ? city.name : null;
}

/** Nearest first; supports Ecuadorian intersections ("Calle A y Calle B") and city scoping. */
export async function searchStreets(query: string, near: Point, options: SearchOptions = {}): Promise<Street[]> {
  const text = expand(query);
  const activeCities = options.activeCities ?? [];
  const chosenCity = options.city?.trim() || null;
  const cacheKey = `${norm(text)}|${norm(chosenCity ?? "")}|${near.lat.toFixed(2)},${near.lng.toFixed(2)}`;
  const cached = CACHE.get(cacheKey);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.items;

  const remember = (items: Street[]) => {
    if (items.length > 0) CACHE.set(cacheKey, { at: Date.now(), items });
    return items;
  };

  // Instant 0ms match when the user types an active GoEats city name (e.g. "loja", "quito", "machala")
  const qNorm = norm(text);
  const exactActiveCity = !chosenCity
    ? activeCities.find((c) => norm(c.name) === qNorm)
    : undefined;
  if (exactActiveCity) {
    return remember([{ id: `city-${norm(exactActiveCity.name)}`, lat: exactActiveCity.lat, lng: exactActiveCity.lng, label: exactActiveCity.name, isPlace: true }]);
  }
  const matchedActiveCities: Street[] = !chosenCity
    ? activeCities
        .filter((c) => norm(c.name).startsWith(qNorm))
        .map((c) => ({ id: `city-${norm(c.name)}`, lat: c.lat, lng: c.lng, label: c.name, isPlace: true }))
    : [];

  // 1. Real street intersection search ("10 de agosto y 24 de mayo" or "10 de agosto y 24 de mayo, Loja")
  const ix = parseIntersectionQuery(text);
  if (ix) {
    const cityName = ix.city || chosenCity;
    let anchors: CityAnchor[] = [];
    if (cityName) {
      const resolved = await resolveCityAnchor(cityName, activeCities, near);
      if (resolved) anchors = [resolved];
    } else if (activeCities.length > 0) {
      anchors = activeCities.slice(0, 4);
    } else {
      anchors = [{ name: "", lat: near.lat, lng: near.lng }];
    }

    const foundIx = (await Promise.all(anchors.map((a) => searchIntersectionInAnchor(ix.streetA, ix.streetB, a)))).flat();
    if (foundIx.length > 0) {
      const seen = new Set<string>();
      return remember(
        foundIx
          .filter((item) => {
            const k = norm(item.label);
            if (seen.has(k)) return false;
            seen.add(k);
            return true;
          })
          .slice(0, MAX_RESULTS)
      );
    }
  }

  // 2. Standard street / place search (scoped to chosen city when selected)
  const wantedCity = chosenCity ?? cityInText(text, activeCities);
  const targetAnchor = wantedCity ? await resolveCityAnchor(wantedCity, activeCities, near) : null;
  const searchPoint = targetAnchor ?? near;
  const scopedText = targetAnchor && !norm(text).includes(norm(targetAnchor.name)) ? `${text}, ${targetAnchor.name}` : text;

  const found: Street[] = [...matchedActiveCities];
  let answered = matchedActiveCities.length > 0;
  const ask = async (search: Promise<Street[]>) => {
    try {
      found.push(...(await search));
      answered = true;
    } catch (err) {
      console.warn("Street search failed:", err);
    }
  };

  // Run Photon and Nominatim in parallel so a slow server never doubles wait time
  await Promise.all([
    ask(photon(scopedText, searchPoint, targetAnchor ? 0.5 : 0.15)),
    ask(nominatim(scopedText, searchPoint)),
    ...(ix ? [ask(photon(targetAnchor ? `${ix.streetA}, ${targetAnchor.name}` : ix.streetA, searchPoint, 0.4))] : []),
  ]);
  if (!answered) throw new Error("No street service answered");

  const distance = (item: Street) => Math.hypot(item.lat - searchPoint.lat, item.lng - searchPoint.lng);
  const placeRank = (item: Street) => {
    if (item.isIntersection) return 3;
    if (!item.isPlace) return 0;
    const firstPart = norm(item.label.split(",")[0] ?? "");
    if (firstPart === qNorm) return 2;
    if (firstPart.startsWith(qNorm)) return 1;
    return 0;
  };
  const seen = new Set<string>();
  return remember(
    found
      .sort((a, b) => placeRank(b) - placeRank(a) || distance(a) - distance(b))
      .filter((item) => {
        if (!item.label || seen.has(norm(item.label))) return false;
        seen.add(norm(item.label));
        return true;
      })
      .slice(0, MAX_RESULTS)
  );
}

/** Street of a point, or "" when it is not known: the person writes it */
export async function streetName(lat: number, lng: number): Promise<string> {
  try {
    const { address = {}, display_name = "" } = await getJson(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`);
    const road = address.road ?? address.pedestrian;
    if (!road) return display_name.split(", ").slice(0, 3).join(", ");
    return join([[road, address.house_number].filter(Boolean).join(" "), address.neighbourhood ?? address.suburb, address.city ?? address.town ?? address.village]);
  } catch (err) {
    console.warn("Street name not available:", err);
    return "";
  }
}
