import type { StorylineDTO, StoryNodeDTO } from '@booky/shared';

export interface GraphLayout {
  width: number;
  height: number;
  laneY: Map<string, number>;
  nodePos: Map<string, { x: number; y: number; shared: boolean }>;
  paths: { storyline: StorylineDTO; d: string; y: number }[];
  xOf: (t: number) => number;
  tOf: (x: number) => number;
  ticks: { t: number; x: number }[];
  tMin: number;
  tMax: number;
}

export const LANE_GAP = 76;
export const TOP = 44;
export const LEFT = 132;
const BEND = 34;

/**
 * Calcule le dessin du graphe : une ligne horizontale par personnage, et quand une scène
 * réunit plusieurs lignes, elles convergent vers la scène (à mi-hauteur) puis repartent.
 */
export function layoutGraph(
  storylines: StorylineDTO[],
  nodes: StoryNodeDTO[],
  pxPerUnit: number,
  minWidth = 0,
): GraphLayout {
  const sorted = [...storylines].sort((a, b) => a.position - b.position);
  const laneY = new Map(sorted.map((s, i) => [s.id, TOP + 24 + i * LANE_GAP]));
  const times = nodes.map((n) => n.time);
  const tMin = Math.min(0, ...times);
  const tMax = Math.max(10, ...times);
  const xOf = (t: number) => LEFT + 24 + (t - tMin) * pxPerUnit;
  const tOf = (x: number) => (x - LEFT - 24) / pxPerUnit + tMin;
  const width = Math.max(minWidth, xOf(tMax) + 220);
  const height = TOP + 24 + Math.max(1, sorted.length) * LANE_GAP;

  const allYs = [...laneY.values()].sort((a, b) => a - b);
  const nodePos = new Map<string, { x: number; y: number; shared: boolean }>();
  for (const n of nodes) {
    const ys = n.lanes.map((l) => laneY.get(l.storylineId)).filter((y): y is number => y !== undefined);
    if (!ys.length) continue;
    nodePos.set(n.id, { x: xOf(n.time), y: sharedNodeY(ys, allYs), shared: ys.length > 1 });
  }

  const paths = sorted.map((s) => {
    const y0 = laneY.get(s.id)!;
    const own = nodes
      .filter((n) => n.lanes.some((l) => l.storylineId === s.id) && nodePos.has(n.id))
      .map((n) => nodePos.get(n.id)!)
      .sort((a, b) => a.x - b.x);
    let d = `M${LEFT} ${y0}`;
    let lastX = LEFT;
    own.forEach((p, i) => {
      if (Math.abs(p.y - y0) < 0.5) return;
      const prevX = i > 0 ? own[i - 1].x : LEFT;
      const nextX = i < own.length - 1 ? own[i + 1].x : width;
      const bIn = Math.max(6, Math.min(BEND, (p.x - prevX) / 2));
      const bOut = Math.max(6, Math.min(BEND, (nextX - p.x) / 2));
      const startX = Math.max(lastX, p.x - bIn);
      d += ` H${startX} C${p.x - bIn / 2} ${y0} ${p.x - bIn / 2} ${p.y} ${p.x} ${p.y}`;
      d += ` C${p.x + bOut / 2} ${p.y} ${p.x + bOut / 2} ${y0} ${p.x + bOut} ${y0}`;
      lastX = p.x + bOut;
    });
    d += ` H${width - 20}`;
    return { storyline: s, d, y: y0 };
  });

  const step = pxPerUnit >= 60 ? 1 : pxPerUnit >= 25 ? 2 : 5;
  const ticks: { t: number; x: number }[] = [];
  for (let t = Math.ceil(tMin / step) * step; xOf(t) < width - 40; t += step) ticks.push({ t, x: xOf(t) });

  return { width, height, laneY, nodePos, paths, xOf, tOf, ticks, tMin, tMax };
}

/** Distance minimale entre une scène partagée et la ligne d'un personnage qui n'y est pas. */
const CLEARANCE = 24;

/**
 * Hauteur d'une scène partagée : au milieu de ses lignes, sauf si la ligne d'un personnage
 * absent de la scène passe par là (A et C réunis, B entre les deux). La scène se pose alors
 * entre deux lignes, au plus près du milieu, pour qu'on ne croie pas que B en fait partie.
 */
export function sharedNodeY(memberYs: number[], allYs: number[]): number {
  if (memberYs.length < 2) return memberYs[0];
  const mean = memberYs.reduce((a, b) => a + b, 0) / memberYs.length;
  const lo = Math.min(...memberYs);
  const hi = Math.max(...memberYs);
  const members = new Set(memberYs);
  const others = allYs.filter((y) => !members.has(y) && y > lo && y < hi);
  if (others.every((y) => Math.abs(y - mean) >= CLEARANCE)) return mean;
  const inside = allYs.filter((y) => y >= lo && y <= hi);
  let best = mean;
  let bestDist = Number.POSITIVE_INFINITY;
  for (let i = 0; i < inside.length - 1; i++) {
    const mid = (inside[i] + inside[i + 1]) / 2;
    if (Math.abs(mid - mean) < bestDist) {
      best = mid;
      bestDist = Math.abs(mid - mean);
    }
  }
  return best;
}

export const LANE_COLORS = [
  '#2F6FDB',
  '#8B5CF6',
  '#16A34A',
  '#D97706',
  '#DB2777',
  '#0891B2',
  '#65A30D',
  '#DC2626',
];
