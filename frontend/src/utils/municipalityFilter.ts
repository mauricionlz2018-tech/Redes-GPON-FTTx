import { MUNICIPALITIES_DATA, MunicipalityBoundary } from '../data/municipalitiesBoundaries';
import { FiberRoute, NapBox } from '../types';

interface BBox {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

const muniBBoxCache = new Map<string, BBox>();

function getMunicipalityBBox(muni: MunicipalityBoundary): BBox {
  const cached = muniBBoxCache.get(muni.key);
  if (cached) return cached;

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;

  const processRing = (ring: [number, number][]) => {
    for (let i = 0; i < ring.length; i++) {
      const [lat, lng] = ring[i];
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
    }
  };

  if (muni.type === 'Polygon') {
    processRing(muni.coordinates as [number, number][]);
  } else {
    (muni.coordinates as [number, number][][]).forEach(processRing);
  }

  const bbox = { minLat, maxLat, minLng, maxLng };
  muniBBoxCache.set(muni.key, bbox);
  return bbox;
}

export function pointInRing(lat: number, lng: number, ring: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect =
      (yi > lng) !== (yj > lng) &&
      lat < ((xj - xi) * (lng - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function pointInMunicipalityPolygon(lat: number, lng: number, muni: MunicipalityBoundary): boolean {
  const bbox = getMunicipalityBBox(muni);
  if (lat < bbox.minLat || lat > bbox.maxLat || lng < bbox.minLng || lng > bbox.maxLng) {
    return false;
  }
  if (muni.type === 'Polygon') {
    return pointInRing(lat, lng, muni.coordinates as [number, number][]);
  }
  const polys = muni.coordinates as [number, number][][];
  for (let i = 0; i < polys.length; i++) {
    if (pointInRing(lat, lng, polys[i])) return true;
  }
  return false;
}

/**
 * Encuentra la clave del municipio al que pertenece una coordenada.
 * Si cae ligeramente fuera de los polígonos oficiales (ej. límites carreteros),
 * se asigna al municipio más cercano por centroide.
 */
export function resolveMunicipalityKeyForPoint(lat: number, lng: number): string {
  for (let i = 0; i < MUNICIPALITIES_DATA.length; i++) {
    if (pointInMunicipalityPolygon(lat, lng, MUNICIPALITIES_DATA[i])) {
      return MUNICIPALITIES_DATA[i].key;
    }
  }

  let closestKey = '';
  let minDistSq = Infinity;
  for (let i = 0; i < MUNICIPALITIES_DATA.length; i++) {
    const [cLat, cLng] = MUNICIPALITIES_DATA[i].center;
    const dSq = (lat - cLat) * (lat - cLat) + (lng - cLng) * (lng - cLng);
    if (dSq < minDistSq) {
      minDistSq = dSq;
      closestKey = MUNICIPALITIES_DATA[i].key;
    }
  }
  return closestKey;
}

export function isPointInSelectedMunicipality(
  lat: number,
  lng: number,
  selectedMunicipality: string
): boolean {
  if (!selectedMunicipality) return false;
  if (selectedMunicipality === 'all' || selectedMunicipality === 'red-completa') return true;
  const muni = MUNICIPALITIES_DATA.find((m) => m.key === selectedMunicipality);
  if (!muni) return false;
  if (pointInMunicipalityPolygon(lat, lng, muni)) return true;
  return resolveMunicipalityKeyForPoint(lat, lng) === selectedMunicipality;
}

export function isRouteInSelectedMunicipality(
  route: FiberRoute,
  selectedMunicipality: string
): boolean {
  if (!selectedMunicipality) return false;
  if (selectedMunicipality === 'all' || selectedMunicipality === 'red-completa') return true;
  if (!route.coordenadas || route.coordenadas.length === 0) return false;

  const muni = MUNICIPALITIES_DATA.find((m) => m.key === selectedMunicipality);
  if (!muni) return false;

  // Muestreo rápido de vértices (incluye inicio, fin y puntos intermedios)
  const coords = route.coordenadas;
  const step = coords.length > 40 ? Math.max(1, Math.floor(coords.length / 25)) : 1;
  for (let i = 0; i < coords.length; i += step) {
    const [lat, lng] = coords[i];
    if (pointInMunicipalityPolygon(lat, lng, muni)) return true;
  }
  const last = coords[coords.length - 1];
  if (pointInMunicipalityPolygon(last[0], last[1], muni)) return true;

  // Fallback si toda la ruta cae justo en límite fronterizo
  return resolveMunicipalityKeyForPoint(coords[0][0], coords[0][1]) === selectedMunicipality;
}

export function isNapInSelectedMunicipality(
  nap: NapBox,
  selectedMunicipality: string
): boolean {
  if (!selectedMunicipality) return false;
  if (selectedMunicipality === 'all' || selectedMunicipality === 'red-completa') return true;
  if (nap.coordenadas_gps && typeof nap.coordenadas_gps.lat === 'number' && typeof nap.coordenadas_gps.lng === 'number') {
    return isPointInSelectedMunicipality(nap.coordenadas_gps.lat, nap.coordenadas_gps.lng, selectedMunicipality);
  }
  const muni = MUNICIPALITIES_DATA.find((m) => m.key === selectedMunicipality);
  if (muni) {
    const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const combined = norm(`${nap.zona || ''} ${nap.direccion_texto || ''} ${nap.identificador || ''}`);
    const targetName = norm(muni.name.split('/')[0].trim());
    if (targetName && combined.includes(targetName)) return true;
  }
  return false;
}
