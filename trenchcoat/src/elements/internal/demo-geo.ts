/*
 * Saltmere – an invented coastal province for the map demos, docs and tests. Twelve districts on a rough 4 × 3 grid
 * with the sea to the east (an island belongs to Gullhaven), and eight towns. Nothing here is a real place: the
 * coordinates sit in open ocean so no one mistakes it for one.
 */
import type { GeoFeature, GeoFeatureCollection } from "./geo";

const W = -40;
const N = 46;
const DX = 0.75;
const DY = 0.62;
// Hand-placed nudges for the grid's corners, so the districts aren't boxes: [row][col] → [dlon, dlat]
const NUDGE: [number, number][][] = [
  [[0, 0], [0.08, 0.05], [-0.06, 0.09], [0.1, 0.02], [0.18, -0.04]],
  [[0.05, 0.04], [-0.09, 0.07], [0.12, -0.05], [-0.04, 0.08], [0.32, 0.02]],
  [[-0.03, -0.06], [0.1, -0.02], [-0.08, 0.06], [0.07, -0.09], [0.12, 0.05]],
  [[0, 0], [-0.06, -0.04], [0.09, -0.07], [-0.05, 0.03], [0.26, -0.02]],
];
const corner = (r: number, c: number): [number, number] => [+(W + c * DX + NUDGE[r][c][0]).toFixed(3), +(N - r * DY + NUDGE[r][c][1]).toFixed(3)];

/** The districts, west to east, north to south */
const NAMES = [
  ["Northmoor", "Larkspur", "Copperfold", "Kestrel Point"],
  ["Ivel Downs", "Harrowmere", "Fennick", "Gullhaven"],
  ["Marrow Fen", "Dunmarsh", "Eastwick", "Brindle Bay"],
];

/** The coast's bends between the eastern corners, as [dlon, dlat] from the straight line's midpoint */
const COAST: [number, number][] = [
  [0.14, 0.04],
  [-0.12, -0.03],
  [0.2, 0.05],
];

function district(r: number, c: number): GeoFeature {
  const ring: [number, number][] = [corner(r, c), corner(r, c + 1)];
  if (c === 3) {
    const a = corner(r, 4);
    const b = corner(r + 1, 4);
    ring.push([+((a[0] + b[0]) / 2 + COAST[r][0]).toFixed(3), +((a[1] + b[1]) / 2 + COAST[r][1]).toFixed(3)]);
  }
  ring.push(corner(r + 1, c + 1), corner(r + 1, c), corner(r, c));
  const name = NAMES[r][c];
  const id = name.toLowerCase().replace(/\s+/g, "-");
  // Gullhaven has an island off its coast
  if (id === "gullhaven") {
    const island: [number, number][] = [
      [-36.62, 45.4],
      [-36.48, 45.36],
      [-36.5, 45.24],
      [-36.66, 45.26],
      [-36.62, 45.4],
    ];
    return { type: "Feature", id, properties: { name }, geometry: { type: "MultiPolygon", coordinates: [[ring], [island]] } };
  }
  return { type: "Feature", id, properties: { name }, geometry: { type: "Polygon", coordinates: [ring] } };
}

/** Saltmere's twelve districts: `id` is the name in kebab case, `properties.name` the name */
export const SALTMERE: GeoFeatureCollection<{ name: string }> = {
  type: "FeatureCollection",
  features: NAMES.flatMap((row, r) => row.map((_, c) => district(r, c))) as GeoFeature<{ name: string }>[],
};

/** The district ids, in the order of SALTMERE's features */
export const SALTMERE_DISTRICTS = SALTMERE.features.map((f) => String(f.id));

/** Saltmere's towns: [longitude, latitude], the people living there in thousands, and what kind of place each is */
export const SALTMERE_TOWNS = [
  { id: "port-saltmere", name: "Port Saltmere", lon: -37.35, lat: 45.05, people: 182, kind: "Port" },
  { id: "fennick-cross", name: "Fennick Cross", lon: -38.15, lat: 45.08, people: 64, kind: "Market town" },
  { id: "harrow", name: "Harrow", lon: -38.95, lat: 45.1, people: 41, kind: "Market town" },
  { id: "kestrel", name: "Kestrel", lon: -37.4, lat: 45.75, people: 23, kind: "Port" },
  { id: "northmoor-gate", name: "Northmoor Gate", lon: -39.6, lat: 45.72, people: 12, kind: "Village" },
  { id: "ivelford", name: "Ivelford", lon: -39.65, lat: 45.08, people: 18, kind: "Village" },
  { id: "brindle", name: "Brindle", lon: -37.25, lat: 44.42, people: 57, kind: "Port" },
  { id: "dunmarsh-end", name: "Dunmarsh End", lon: -38.85, lat: 44.45, people: 9, kind: "Village" },
];
