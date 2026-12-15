import { Spinner } from '../../components/ui';
import { StoryGraph } from '../../features/story-graph/StoryGraph';
import { useProjectCtx } from '../../lib/project';
import { useGraph } from '../../lib/queries';

/** La vue graphique du projet, en pleine page. */
export function GraphPage() {
  const { pid, revealFolder } = useProjectCtx();
  const graph = useGraph(pid);
  if (graph.isLoading)
    return (
      <div className="p-8">
        <Spinner />
      </div>
    );
  if (!graph.data) return <p className="p-8 text-muted">Projet introuvable.</p>;
  return (
    <main className="flex min-h-[560px] flex-1 flex-col md:min-h-0">
      <StoryGraph pid={pid} graph={graph.data} onOpenFolder={revealFolder} />
    </main>
  );
}
