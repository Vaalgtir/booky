export interface CursorLane {
  id: string;
  name: string;
  color: string;
}
export interface CursorNode {
  id: string;
  title: string;
  time: number;
  lanes: { storylineId: string; action: string }[];
}
export interface NowRow {
  storylineId: string;
  name: string;
  color: string;
  nodeId: string | null;
  text: string;
}

/** Pour chaque ligne, la dernière scène dont le temps est ≤ t, et ce qu'y fait le personnage. */
export function nowAt(lanes: CursorLane[], nodes: CursorNode[], t: number): NowRow[] {
  return lanes.map((lane) => {
    let best: CursorNode | null = null;
    for (const n of nodes) {
      if (n.time > t) continue;
      if (!n.lanes.some((l) => l.storylineId === lane.id)) continue;
      if (!best || n.time >= best.time) best = n;
    }
    const found = best as CursorNode | null;
    const action = found?.lanes.find((l) => l.storylineId === lane.id)?.action?.trim();
    return {
      storylineId: lane.id,
      name: lane.name,
      color: lane.color,
      nodeId: found?.id ?? null,
      text: found ? action || found.title : 'Pas encore entré en scène',
    };
  });
}
