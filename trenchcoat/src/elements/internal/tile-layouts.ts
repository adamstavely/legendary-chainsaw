/*
 * Tile layouts for <tc-tile-grid-map>: each region one equal-size tile at a row and column that roughly keeps its
 * place on the map. Written for this library – a common arrangement of the US states, not traced from any map.
 */

/** A region's tile: its id (shown on the tile), full name, and where it sits */
export type TileGridCell = { id: string; label: string; row: number; col: number };

/** The 50 US states and DC on an 8 × 12 grid, by postal code */
const US = `AK Alaska 0 0|ME Maine 0 11|VT Vermont 1 10|NH New_Hampshire 1 11|WA Washington 2 1|ID Idaho 2 2|MT Montana 2 3|ND North_Dakota 2 4|MN Minnesota 2 5|IL Illinois 2 6|WI Wisconsin 2 7|MI Michigan 2 8|NY New_York 2 9|RI Rhode_Island 2 10|MA Massachusetts 2 11|OR Oregon 3 1|NV Nevada 3 2|WY Wyoming 3 3|SD South_Dakota 3 4|IA Iowa 3 5|IN Indiana 3 6|OH Ohio 3 7|PA Pennsylvania 3 8|NJ New_Jersey 3 9|CT Connecticut 3 10|CA California 4 1|UT Utah 4 2|CO Colorado 4 3|NE Nebraska 4 4|MO Missouri 4 5|KY Kentucky 4 6|WV West_Virginia 4 7|VA Virginia 4 8|MD Maryland 4 9|DE Delaware 4 10|AZ Arizona 5 2|NM New_Mexico 5 3|KS Kansas 5 4|AR Arkansas 5 5|TN Tennessee 5 6|NC North_Carolina 5 7|SC South_Carolina 5 8|DC District_of_Columbia 5 9|OK Oklahoma 6 4|LA Louisiana 6 5|MS Mississippi 6 6|AL Alabama 6 7|GA Georgia 6 8|HI Hawaii 7 0|TX Texas 7 4|FL Florida 7 9`;

export const usStates: readonly TileGridCell[] = US.split("|").map((s) => {
  const [id, name, row, col] = s.split(" ");
  return { id, label: name.replace(/_/g, " "), row: Number(row), col: Number(col) };
});

export type TileGridLayoutName = "us-states";
export const tileLayouts: Record<TileGridLayoutName, readonly TileGridCell[]> = { "us-states": usStates };

/** Where a tile's centre sits, in tile widths: hexes shift every other row half a tile and pack rows closer */
export function tileCentre(c: TileGridCell, hex: boolean) {
  return { x: c.col + 0.5 + (hex && c.row % 2 ? 0.5 : 0), y: hex ? c.row * 0.866 + 0.577 : c.row + 0.5 };
}

/**
 * The tile from `from` in a direction (dx, dy of -1, 0 or 1): the nearest one ahead, favouring those in line, or -1
 * when there's none that way
 */
export function tileToward(cells: readonly TileGridCell[], from: number, dx: number, dy: number, hex: boolean): number {
  const a = tileCentre(cells[from], hex);
  let best = -1;
  let score = Infinity;
  cells.forEach((c, i) => {
    if (i === from) return;
    const b = tileCentre(c, hex);
    const along = (b.x - a.x) * dx + (b.y - a.y) * dy;
    const across = Math.abs((b.x - a.x) * dy - (b.y - a.y) * dx);
    // Only tiles ahead, within a cone: far off to the side isn't "that way"
    if (along < 0.25 || across > along + 1) return;
    const s = along + across * 2.5;
    if (s < score) {
      score = s;
      best = i;
    }
  });
  return best;
}
