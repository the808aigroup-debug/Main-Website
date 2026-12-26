import type { GridPoint } from "./types";

const MILES_PER_DEGREE_LAT = 69;

export function buildGrid(centerLat: number, centerLng: number, size: number, radiusMiles: number): GridPoint[] {
  if (size !== 3 && size !== 5 && size !== 7) {
    throw new Error("Grid size must be 3, 5, or 7.");
  }
  if (!(radiusMiles > 0 && radiusMiles <= 15)) {
    throw new Error("Grid radius must be greater than 0 and at most 15 miles.");
  }
  if (!Number.isFinite(centerLat) || !Number.isFinite(centerLng)) {
    throw new Error("A map location is required to build the grid.");
  }

  const latSpan = radiusMiles / MILES_PER_DEGREE_LAT;
  const milesPerDegreeLng = MILES_PER_DEGREE_LAT * Math.cos((centerLat * Math.PI) / 180);
  const lngSpan = milesPerDegreeLng === 0 ? latSpan : radiusMiles / milesPerDegreeLng;
  const points: GridPoint[] = [];

  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      const rowOffset = (row / (size - 1)) * 2 - 1;
      const colOffset = (col / (size - 1)) * 2 - 1;
      points.push({
        row,
        col,
        latitude: roundCoord(centerLat + rowOffset * latSpan),
        longitude: roundCoord(centerLng + colOffset * lngSpan),
        rank: null,
        displayRank: "—",
      });
    }
  }

  return points;
}

function roundCoord(value: number): number {
  return Math.round(value * 1e5) / 1e5;
}

export function positionOf(placeId: string, orderedIds: string[]): { rank: number | null; display: string } {
  const index = orderedIds.findIndex((id) => id === placeId);
  if (index === -1 || index >= 20) return { rank: null, display: "20+" };
  return { rank: index + 1, display: String(index + 1) };
}

export function summarizeRanks(points: GridPoint[]): { averageRank: number | null; averageRankLabel: string; pointsFailed: number } {
  const failed = points.filter((point) => point.displayRank === "—").length;
  const usable = points.filter((point) => point.displayRank !== "—");
  if (usable.length === 0) {
    return { averageRank: null, averageRankLabel: "Not available", pointsFailed: failed };
  }
  const total = usable.reduce((sum, point) => sum + (point.rank ?? 21), 0);
  const average = Math.round((total / usable.length) * 10) / 10;
  const outside = usable.some((point) => point.rank == null);
  return {
    averageRank: average,
    averageRankLabel: outside ? `${average.toFixed(1)} (20+ counts as 21)` : average.toFixed(1),
    pointsFailed: failed,
  };
}
