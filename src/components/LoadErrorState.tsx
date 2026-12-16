import { RefreshCw, TriangleAlert } from 'lucide-react';

export function LoadErrorState({
  title,
  description,
  onRetry,
}: {
  title: string;
  description: string;
  onRetry: () => void;
}) {
  return (
    <div className="load-error-state" role="alert">
      <span className="load-error-icon"><TriangleAlert size={18} /></span>
      <h2>{title}</h2>
      <p>{description}</p>
      <button type="button" className="btn btn-outline btn-small" onClick={onRetry}>
        <RefreshCw size={14} /> Tentar novamente
      </button>
    </div>
  );
}
