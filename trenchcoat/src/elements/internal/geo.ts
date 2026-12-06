/*
 * Plane geometry for the map elements (tc-choropleth-map, tc-symbol-map, tc-flow-map, tc-tile-grid-map): GeoJSON
 * features in, SVG paths, centroids and bounds out. Two projections – equirectangular and Mercator – fitted to a box;
 * a neighbour lookup by shared corners, for moving between regions with the arrow keys. No geo library and no
 * bundled geometry: pages pass their own GeoJSON.
 *
 * Positions are [longitude, latitude] in degrees, as in GeoJSON. Projected points are [x, y] in px, y down.
 */

/** [longitude, latitude] in degrees */
export type GeoPosition = readonly [number, number] | readonly number[];

export type GeoPolygon = { type: "Polygon"; coordinates: readonly (readonly GeoPosition[])[] };
export type GeoMultiPolygon = { type: "MultiPolygon"; coordinates: readonly (readonly (readonly GeoPosition[])[])[] };
export type GeoPoint = { type: "Point"; coordinates: GeoPosition };
export type GeoGeometry = GeoPolygon | GeoMultiPolygon | GeoPoint;

/** A GeoJSON Feature: a region (Polygon, MultiPolygon) or a place (Point) */
export interface GeoFeature<P = Record<string, unknown>> {
  type: "Feature";
  id?: string | number;
  properties?: P | null;
  geometry: GeoGeometry | null;
}

/** A GeoJSON FeatureCollection */
export interface GeoFeatureCollection<P = Record<string, unknown>> {
  type: "FeatureCollection";
  features: readonly GeoFeature<P>[];
}

/** What the map elements take as `regions`: a FeatureCollection or a list of Features */
export type GeoInput = GeoFeatureCollection | readonly GeoFeature[];

export type ProjectionName = "equirectangular" | "mercator";

/** [[west, south], [east, north]] in degrees */
export type GeoBounds = [[number, number], [number, number]];

/** A projection fitted to a box: degrees to px and back */
export interface FittedProjection {
  (p: GeoPosition): [number, number];
  invert(x: number, y: number): [number, number];
  /** px per radian */
  scale: number;
}

const RAD = Math.PI / 180;
/** Mercator runs to infinity at the poles: latitudes are clamped here */
const MAX_LAT = 85.05;

/** The projection in radians, y up */
function raw(name: ProjectionName, lon: number, lat: number): [number, number] {
  const x = lon * RAD;
  if (name === "mercator") {
    const phi = Math.max(-MAX_LAT, Math.min(MAX_LAT, lat)) * RAD;
    return [x, Math.log(Math.tan(Math.PI / 4 + phi / 2))];
  }
  return [x, lat * RAD];
}

function rawInvert(name: ProjectionName, x: number, y: number): [number, number] {
  if (name === "mercator") return [x / RAD, (2 * Math.atan(Math.exp(y)) - Math.PI / 2) / RAD];
  return [x / RAD, y / RAD];
}

/** The features of a FeatureCollection or list, without the nulls */
export function featureList(input: GeoInput | null | undefined): GeoFeature[] {
  if (!input) return [];
  const list = Array.isArray(input) ? (input as readonly GeoFeature[]) : (input as GeoFeatureCollection).features;
  return (list ?? []).filter((f): f is GeoFeature => !!f && typeof f === "object");
}

/** A feature's id: `properties[idField]`, else `id`, else its index */
export function featureId(f: GeoFeature, i: number, idField = "id"): string {
  const p = f.properties as Record<string, unknown> | null | undefined;
  const v = p?.[idField] ?? f.id;
  return v === undefined || v === null || v === "" ? String(i) : String(v);
}

/** A feature's name: `properties[nameField]`, else its id */
export function featureName(f: GeoFeature, i: number, nameField = "name", idField = "id"): string {
  const p = f.properties as Record<string, unknown> | null | undefined;
  const v = p?.[nameField];
  return typeof v === "string" && v ? v : featureId(f, i, idField);
}

/** Every polygon of a geometry as its rings – a Point has none */
export function polygonsOf(g: GeoGeometry | null | undefined): (readonly (readonly GeoPosition[])[])[] {
  if (!g) return [];
  if (g.type === "Polygon") return [g.coordinates];
  if (g.type === "MultiPolygon") return [...g.coordinates];
  return [];
}

/** Every position in a geometry */
function positionsOf(g: GeoGeometry | null | undefined): GeoPosition[] {
  if (!g) return [];
  if (g.type === "Point") return [g.coordinates];
  return polygonsOf(g).flatMap((rings) => rings.flatMap((r) => [...r]));
}

const valid = (p: GeoPosition) => Number.isFinite(p[0]) && Number.isFinite(p[1]);

/** The box round features and loose positions; null when there's nothing */
export function geoBounds(features: readonly GeoFeature[], extra: readonly GeoPosition[] = []): GeoBounds | null {
  let w = Infinity;
  let s = Infinity;
  let e = -Infinity;
  let n = -Infinity;
  const add = (p: GeoPosition) => {
    if (!valid(p)) return;
    w = Math.min(w, p[0]);
    e = Math.max(e, p[0]);
    s = Math.min(s, p[1]);
    n = Math.max(n, p[1]);
  };
  for (const f of features) for (const p of positionsOf(f.geometry)) add(p);
  for (const p of extra) add(p);
  return w <= e ? [[w, s], [e, n]] : null;
}

/** Height over width of the bounds as projected – for a map's default height */
export function projectedAspect(name: ProjectionName, b: GeoBounds | null): number {
  if (!b) return 0.6;
  const [x0, y0] = raw(name, b[0][0], b[0][1]);
  const [x1, y1] = raw(name, b[1][0], b[1][1]);
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  return dx > 1e-9 ? dy / dx : 1;
}

/**
 * A projection that fits the bounds into a width × height box, `pad` px in from each side and centred. A single
 * point (or none) gets a span of a degree round it.
 */
export function fitProjection(name: ProjectionName, bounds: GeoBounds | null, width: number, height: number, pad = 8): FittedProjection {
  let b = bounds ?? [[-0.5, -0.5], [0.5, 0.5]];
  if (b[1][0] - b[0][0] < 1e-6 && b[1][1] - b[0][1] < 1e-6) b = [[b[0][0] - 0.5, b[0][1] - 0.5], [b[1][0] + 0.5, b[1][1] + 0.5]];
  const [x0, y0] = raw(name, b[0][0], b[0][1]);
  const [x1, y1] = raw(name, b[1][0], b[1][1]);
  const w = Math.max(1, width - pad * 2);
  const h = Math.max(1, height - pad * 2);
  const k = Math.min(w / Math.max(1e-9, x1 - x0), h / Math.max(1e-9, y1 - y0));
  const ox = pad + (w - (x1 - x0) * k) / 2 - x0 * k;
  const oy = pad + (h - (y1 - y0) * k) / 2 + y1 * k;
  const project = ((p: GeoPosition) => {
    const [x, y] = raw(name, p[0], p[1]);
    return [ox + x * k, oy - y * k];
  }) as FittedProjection;
  project.invert = (x, y) => rawInvert(name, (x - ox) / k, (oy - y) / k);
  project.scale = k;
  return project;
}

const f1 = (n: number) => String(Math.round(n * 10) / 10);

/** A geometry's SVG path data under a projection; a Point gives "" (draw places as symbols) */
export function geoPath(g: GeoGeometry | null | undefined, project: (p: GeoPosition) => [number, number]): string {
  let d = "";
  for (const rings of polygonsOf(g)) {
    for (const ring of rings) {
      let first = true;
      for (const p of ring) {
        if (!valid(p)) continue;
        const [x, y] = project(p);
        d += `${first ? "M" : "L"}${f1(x)} ${f1(y)}`;
        first = false;
      }
      if (!first) d += "Z";
    }
  }
  return d;
}

/** A ring's signed area and centroid in its own plane */
function ringStats(pts: readonly (readonly [number, number])[]) {
  let a = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0, n = pts.length; i < n; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % n];
    const c = x0 * y1 - x1 * y0;
    a += c;
    cx += (x0 + x1) * c;
    cy += (y0 + y1) * c;
  }
  a /= 2;
  return a === 0 ? { a: 0, x: pts[0]?.[0] ?? 0, y: pts[0]?.[1] ?? 0 } : { a, x: cx / (6 * a), y: cy / (6 * a) };
}

/**
 * The centroid of a geometry under a projection, in px: the area-weighted centre of its largest polygon (so a
 * province with islands is labelled on its mainland), holes subtracted. A Point is its own position
 */
export function projectedCentroid(g: GeoGeometry | null | undefined, project: (p: GeoPosition) => [number, number]): [number, number] | null {
  if (!g) return null;
  if (g.type === "Point") return valid(g.coordinates) ? project(g.coordinates) : null;
  let best: { a: number; x: number; y: number } | null = null;
  for (const rings of polygonsOf(g)) {
    let a = 0;
    let x = 0;
    let y = 0;
    rings.forEach((ring, k) => {
      const s = ringStats(ring.filter(valid).map((p) => project(p)));
      // The outer ring adds, holes take away, whichever way they wind
      const signed = k === 0 ? Math.abs(s.a) : -Math.abs(s.a);
      a += signed;
      x += s.x * signed;
      y += s.y * signed;
    });
    if (a > 0 && (!best || a > best.a)) best = { a, x: x / a, y: y / a };
  }
  if (best) return [best.x, best.y];
  const ps = positionsOf(g).filter(valid);
  if (!ps.length) return null;
  const pp = ps.map((p) => project(p));
  return [pp.reduce((s, p) => s + p[0], 0) / pp.length, pp.reduce((s, p) => s + p[1], 0) / pp.length];
}

/** A geometry's centroid in degrees (the projected centroid under an equirectangular plane) */
export function geoCentroid(g: GeoGeometry | null | undefined): [number, number] | null {
  return projectedCentroid(g, (p) => [p[0], p[1]]);
}

/** Whether a projected point lies inside a geometry (even–odd across all its rings) */
export function containsPoint(g: GeoGeometry | null | undefined, project: (p: GeoPosition) => [number, number], x: number, y: number): boolean {
  let inside = false;
  for (const rings of polygonsOf(g)) {
    for (const ring of rings) {
      const pts = ring.filter(valid).map((p) => project(p));
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i];
        const [xj, yj] = pts[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
    }
  }
  return inside;
}

/**
 * Which features touch which: two regions are neighbours when they share a corner (to six decimal places, so a
 * shared edge always counts). Index → the indices of its neighbours
 */
export function neighbours(features: readonly GeoFeature[]): Set<number>[] {
  const byCorner = new Map<string, number[]>();
  features.forEach((f, i) => {
    const seen = new Set<string>();
    for (const rings of polygonsOf(f.geometry))
      for (const ring of rings)
        for (const p of ring) {
          if (!valid(p)) continue;
          const key = `${p[0].toFixed(6)},${p[1].toFixed(6)}`;
          if (seen.has(key)) continue;
          seen.add(key);
          const list = byCorner.get(key);
          if (list) list.push(i);
          else byCorner.set(key, [i]);
        }
  });
  const out = features.map(() => new Set<number>());
  for (const list of byCorner.values()) for (const a of list) for (const b of list) if (a !== b) out[a].add(b);
  return out;
}

export type GeoDirection = "up" | "down" | "left" | "right";

const DIRS: Record<GeoDirection, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/**
 * The region to move to from `from` with an arrow key: among its neighbours (`adjacency`, from `neighbours`), the one
 * whose centre lies most nearly that way; with no neighbour that way, the nearest centre that way of all the others
 * (an island, a gap). Centres are in px, y down. null when nothing lies that way
 */
export function neighbourToward(from: number, dir: GeoDirection, centres: readonly ([number, number] | null)[], adjacency?: readonly Set<number>[]): number | null {
  const c = centres[from];
  if (!c) return null;
  const [ux, uy] = DIRS[dir];
  const score = (j: number) => {
    const p = centres[j];
    if (!p || j === from) return null;
    const dx = p[0] - c[0];
    const dy = p[1] - c[1];
    const along = dx * ux + dy * uy;
    if (along <= 0) return null;
    const across = Math.abs(dx * uy - dy * ux);
    // Inside a 60° cone each way of the arrow; beyond that only if nothing else is
    if (across > along * 1.75) return null;
    return Math.hypot(dx, dy) * (1 + across / along);
  };
  const pick = (cands: Iterable<number>) => {
    let best: number | null = null;
    let bestScore = Infinity;
    for (const j of cands) {
      const s = score(j);
      if (s !== null && s < bestScore) {
        best = j;
        bestScore = s;
      }
    }
    return best;
  };
  return pick(adjacency?.[from] ?? []) ?? pick(centres.keys());
}
