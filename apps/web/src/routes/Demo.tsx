import { useQuery } from '@tanstack/react-query';
import { Spinner } from '../components/ui';
import { api } from '../lib/api';
import { ProjectView } from './ProjectPage';

export function DemoProject() {
  const demo = useQuery({
    queryKey: ['demo-project'],
    queryFn: () => api.get<{ id: string }>('/api/demo/project'),
  });
  if (demo.isLoading)
    return (
      <div className="p-8">
        <Spinner />
      </div>
    );
  if (!demo.data) return <p className="p-8 text-muted">La démo n’est pas disponible pour le moment.</p>;
  return <ProjectView pid={demo.data.id} />;
}
