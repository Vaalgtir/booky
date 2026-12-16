import { type GraphDTO, nowAt, type StorylineDTO, type StoryNodeDTO } from '@booky/shared';
import { type PointerEvent as RPointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { Booky } from '../../components/brand/Booky';
import { Button, cx, IconButton } from '../../components/ui';
import { IconHelp, IconPlus } from '../../components/ui/icons';
import { ApiError, api } from '../../lib/api';
import { useInvalidate } from '../../lib/queries';
import { useSpace } from '../../lib/space';
import { TOUR_SELECT_SCENE } from '../onboarding/events';
import { layoutGraph } from './layout';
import { NodePanel } from './NodePanel';
import { StorylineModal } from './StorylineModal';

interface Props {
  pid: string;
  graph: GraphDTO;
  onOpenFolder: (folderId: string) => void;
}

const fail = (e: unknown) => toast.error(e instanceof ApiError ? e.message : 'Action impossible');

export function StoryGraph({ pid, graph, onOpenFolder }: Props) {
  const space = useSpace();
  const invalidate = useInvalidate();
  const [zoom, setZoom] = useState(64);
  const [cursor, setCursor] = useState<number | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ id: string; dx: number; startX: number; moved: boolean } | null>(null);
  const [laneModal, setLaneModal] = useState<StorylineDTO | 'new' | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  const nodes = useMemo(() => {
    if (!drag) return graph.nodes;
    return graph.nodes.map((n) => (n.id === drag.id ? { ...n, time: n.time + drag.dx / zoom } : n));
  }, [graph.nodes, drag, zoom]);
  const L = useMemo(() => layoutGraph(graph.storylines, nodes, zoom, 600), [graph.storylines, nodes, zoom]);

  // Une ligne ajoutée apparaît en bas du graphe : on la fait défiler jusqu'à l'écran.
  const laneCount = useRef(graph.storylines.length);
  useEffect(() => {
    const n = graph.storylines.length;
    if (n > laneCount.current) {
      requestAnimationFrame(() =>
        scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' }),
      );
    }
    laneCount.current = n;
  }, [graph.storylines.length]);
  // La visite guidée peut choisir une scène à montrer (de préférence partagée, avec chapitre).
  useEffect(() => {
    const onTour = () => {
      if (selected) return;
      const pick =
        graph.nodes.find((n) => n.chapterDocId && L.nodePos.get(n.id)?.shared) ??
        graph.nodes.find((n) => n.chapterDocId) ??
        graph.nodes[0];
      if (!pick) return;
      setSelected(pick.id);
      const p = L.nodePos.get(pick.id);
      if (p && scroller.current)
        scroller.current.scrollTo({
          left: Math.max(0, p.x - scroller.current.clientWidth / 2),
          behavior: 'smooth',
        });
    };
    window.addEventListener(TOUR_SELECT_SCENE, onTour);
    return () => window.removeEventListener(TOUR_SELECT_SCENE, onTour);
  }, [selected, graph.nodes, L]);

  const t = cursor ?? (graph.nodes.length ? graph.nodes[Math.floor(graph.nodes.length / 2)].time : 0);
  const now = nowAt(graph.storylines, graph.nodes, t);
  const selectedNode = graph.nodes.find((n) => n.id === selected) ?? null;
  const color = (id: string) => graph.storylines.find((s) => s.id === id)?.color ?? '#888';

  const svgX = (clientX: number) => {
    const rect = scroller.current!.getBoundingClientRect();
    return clientX - rect.left + scroller.current!.scrollLeft;
  };

  const onNodeDown = (e: RPointerEvent, n: StoryNodeDTO) => {
    e.stopPropagation();
    if (space.readOnly) {
      setSelected(n.id);
      return;
    }
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    setDrag({ id: n.id, dx: 0, startX: e.clientX, moved: false });
  };
  const onNodeMove = (e: RPointerEvent) => {
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    setDrag({ ...drag, dx, moved: drag.moved || Math.abs(dx) > 3 });
  };
  const onNodeUp = async (n: StoryNodeDTO) => {
    if (!drag) return;
    const d = drag;
    setDrag(null);
    if (!d.moved) {
      setSelected(n.id);
      return;
    }
    const time = Math.round((n.time + d.dx / zoom) * 4) / 4;
    try {
      await api.patch(`${space.apiBase}/nodes/${n.id}`, { time });
      await invalidate('graph', pid);
    } catch (e) {
      fail(e);
    }
  };

  const addNodeOn = async (storylineId: string, clientX: number) => {
    if (space.readOnly) return;
    const time = Math.round(L.tOf(svgX(clientX)) * 4) / 4;
    try {
      const node = await api.post<StoryNodeDTO>(`${space.apiBase}/projects/${pid}/nodes`, {
        title: 'Nouvelle scène',
        time,
        lanes: [{ storylineId, action: '' }],
      });
      await invalidate('graph', pid);
      setSelected(node.id);
    } catch (e) {
      fail(e);
    }
  };

  const onCursorDrag = (e: RPointerEvent) => {
    if (e.buttons !== 1) return;
    setCursor(Math.max(L.tMin, Math.min(L.tMax + 2, L.tOf(svgX(e.clientX)))));
  };

  const empty = graph.storylines.length === 0;
  const timeLabelAt = (time: number) => {
    let best: StoryNodeDTO | null = null;
    for (const n of graph.nodes)
      if (n.time <= time && n.timeLabel && (!best || n.time >= best.time)) best = n;
    return best?.timeLabel || `Temps ${Math.round(time * 10) / 10}`;
  };

  return (
    <section aria-label="Vue graphique de l’histoire" className="flex min-h-0 flex-1">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-11 shrink-0 items-center gap-2 border-b border-line px-4">
          <strong className="text-sm text-strong">Lignes de narration</strong>
          {!space.demo && (
            <Link
              to="/app/aide/lignes-et-curseur"
              aria-label="Comment marchent les lignes et le curseur ?"
              title="Comment ça marche ?"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-hover"
            >
              <IconHelp size={15} />
            </Link>
          )}
          <div className="flex-1" />
          <span className="hidden text-xs text-muted lg:inline">
            {space.readOnly
              ? 'Cliquez sur une scène pour la lire'
              : 'Double-clic sur une ligne : nouvelle scène · glisser : déplacer'}
          </span>
          <IconButton label="Dézoomer" onClick={() => setZoom((z) => Math.max(16, z / 1.4))}>
            −
          </IconButton>
          <IconButton label="Zoomer" onClick={() => setZoom((z) => Math.min(220, z * 1.4))}>
            +
          </IconButton>
          {!space.readOnly && (
            <Button size="sm" data-tour="add-line" onClick={() => setLaneModal('new')}>
              <IconPlus size={14} /> Ligne
            </Button>
          )}
        </div>

        {empty ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
            <Booky mood="ecrit" size={90} className="text-strong" />
            <p className="m-0 max-w-sm text-sm text-muted">
              Ajoutez une ligne par personnage (ou par intrigue). Vous y poserez ensuite les scènes qu’il
              traverse.
            </p>
            {!space.readOnly && (
              <Button variant="primary" onClick={() => setLaneModal('new')}>
                <IconPlus size={14} /> Ajouter un personnage
              </Button>
            )}
          </div>
        ) : (
          <div ref={scroller} data-tour="graph" className="relative min-h-0 flex-1 overflow-auto">
            <svg
              width={L.width}
              height={L.height + 8}
              className="block select-none"
              role="img"
              aria-label="Lignes des personnages et scènes"
            >
              {/* Axe du temps et curseur */}
              <g onPointerDown={onCursorDrag} onPointerMove={onCursorDrag} className="cursor-ew-resize">
                <rect x={L.xOf(L.tMin) - 20} y={0} width={L.width} height={TOP_AXIS} fill="transparent" />
                {L.ticks.map((tk) => (
                  <g key={tk.t}>
                    <line
                      x1={tk.x}
                      x2={tk.x}
                      y1={TOP_AXIS - 6}
                      y2={L.height}
                      stroke="var(--border)"
                      strokeDasharray="2 6"
                    />
                    <text x={tk.x} y={TOP_AXIS - 12} textAnchor="middle" fontSize={11} fill="var(--muted)">
                      {tk.t}
                    </text>
                  </g>
                ))}
              </g>
              {L.paths.map((p) => (
                <g key={p.storyline.id}>
                  <path
                    d={`M${L.xOf(L.tMin) - 10} ${p.y}H${L.width}`}
                    stroke="transparent"
                    strokeWidth={28}
                    onDoubleClick={(e) => addNodeOn(p.storyline.id, e.clientX)}
                    className={space.readOnly ? '' : 'cursor-copy'}
                  />
                  <path
                    d={p.d}
                    fill="none"
                    stroke={p.storyline.color}
                    strokeWidth={4}
                    strokeLinecap="round"
                    pointerEvents="none"
                  />
                </g>
              ))}
              <line
                x1={L.xOf(t)}
                x2={L.xOf(t)}
                y1={TOP_AXIS - 4}
                y2={L.height}
                stroke="var(--accent)"
                strokeWidth={2}
                strokeDasharray="5 4"
                pointerEvents="none"
              />
              <circle cx={L.xOf(t)} cy={TOP_AXIS - 4} r={6} fill="var(--accent)" pointerEvents="none" />
              {nodes.map((n) => {
                const p = L.nodePos.get(n.id);
                if (!p) return null;
                const isSel = n.id === selected;
                const stroke = p.shared ? 'var(--strong)' : color(n.lanes[0].storylineId);
                return (
                  <g
                    key={n.id}
                    onPointerDown={(e) => onNodeDown(e, n)}
                    onPointerMove={onNodeMove}
                    onPointerUp={() => onNodeUp(n)}
                    className={space.readOnly ? 'cursor-pointer' : 'cursor-grab'}
                    role="button"
                    aria-label={`Scène : ${n.title}`}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setSelected(n.id);
                    }}
                  >
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={p.shared ? 12 : 9}
                      fill="var(--bg)"
                      stroke={isSel ? 'var(--accent)' : stroke}
                      strokeWidth={isSel ? 5 : 4}
                    />
                    {n.chapterDocId && <circle cx={p.x} cy={p.y} r={3.5} fill={stroke} />}
                    <text
                      x={p.x}
                      y={p.y + (p.shared ? 28 : 25)}
                      textAnchor="middle"
                      fontSize={11.5}
                      fill="var(--text)"
                      stroke="var(--bg)"
                      strokeWidth={4}
                      paintOrder="stroke"
                      strokeLinejoin="round"
                      className="pointer-events-none"
                    >
                      {n.title.length > 22 ? `${n.title.slice(0, 21)}…` : n.title}
                    </text>
                  </g>
                );
              })}
            </svg>
            {/* Noms des lignes, figés à gauche */}
            <div className="pointer-events-none absolute top-0 left-0" style={{ height: L.height }}>
              {L.paths.map((p) => (
                <button
                  key={p.storyline.id}
                  type="button"
                  disabled={space.readOnly}
                  onClick={() => setLaneModal(p.storyline)}
                  className="pointer-events-auto absolute left-0 flex w-[124px] items-center gap-1.5 truncate rounded-r-md bg-bg/90 py-1 pr-2 pl-3 text-left text-xs font-semibold"
                  style={{ top: p.y - 13, color: p.storyline.color }}
                  title={space.readOnly ? p.storyline.name : `Modifier ${p.storyline.name}`}
                >
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: p.storyline.color }} />
                  {p.storyline.name}
                </button>
              ))}
            </div>
          </div>
        )}
        {!empty && (
          <label
            data-tour="cursor"
            className="flex h-10 shrink-0 items-center gap-3 border-t border-line px-4 text-xs text-muted"
          >
            Curseur
            <input
              type="range"
              min={L.tMin}
              max={L.tMax + 1}
              step={0.05}
              value={t}
              onChange={(e) => setCursor(Number(e.target.value))}
              className="flex-1 accent-[var(--accent)]"
            />
            <span className="w-24 truncate text-right font-semibold text-ink">{timeLabelAt(t)}</span>
          </label>
        )}
      </div>

      <aside
        data-tour="graph-side"
        className="hidden w-[300px] shrink-0 flex-col overflow-auto border-l border-line md:flex"
      >
        {selectedNode ? (
          <NodePanel
            key={selectedNode.id}
            pid={pid}
            node={selectedNode}
            storylines={graph.storylines}
            onClose={() => setSelected(null)}
            onOpenFolder={onOpenFolder}
          />
        ) : (
          <div className="flex flex-col gap-3 p-4">
            <div className="flex items-baseline justify-between">
              <strong className="text-[15px] text-strong">À ce moment</strong>
              <span className="text-xs font-semibold text-accent-text">{timeLabelAt(t)}</span>
            </div>
            {now.map((row) => (
              <button
                type="button"
                key={row.storylineId}
                onClick={() => row.nodeId && setSelected(row.nodeId)}
                className="flex flex-col gap-0.5 rounded-lg bg-side px-3 py-2.5 text-left"
              >
                <span className="text-xs font-semibold" style={{ color: row.color }}>
                  {row.name}
                </span>
                <span className={cx('text-sm leading-snug', row.nodeId ? 'text-ink' : 'text-muted')}>
                  {row.text}
                </span>
              </button>
            ))}
            {now.length === 0 && <p className="m-0 text-sm text-muted">Aucun personnage pour l’instant.</p>}
          </div>
        )}
      </aside>

      {laneModal && (
        <StorylineModal
          pid={pid}
          storyline={laneModal === 'new' ? null : laneModal}
          index={graph.storylines.length}
          onClose={() => setLaneModal(null)}
        />
      )}
    </section>
  );
}

const TOP_AXIS = 30;
