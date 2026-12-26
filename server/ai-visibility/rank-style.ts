/** One-hue scale taken from the 808 site: teal for strong positions, navy for weak ones. */
export function rankStyle(display: string): { background: string; color: string } {
  if (display === "—") return { background: "#E7EEF1", color: "#5C6E78" };
  if (display === "20+") return { background: "#0A1F2D", color: "#F7F5F0" };
  const rank = Number(display);
  if (rank <= 3) return { background: "#16B3A6", color: "#0A1F2D" };
  if (rank <= 7) return { background: "#0E8C82", color: "#F7F5F0" };
  if (rank <= 12) return { background: "#123455", color: "#F7F5F0" };
  return { background: "#0A1F2D", color: "#F7F5F0" };
}

export const RANK_LEGEND = [
  ["1–3", "#16B3A6"],
  ["4–7", "#0E8C82"],
  ["8–12", "#123455"],
  ["13–20", "#0A1F2D"],
  ["20+", "#0A1F2D"],
] as const;
