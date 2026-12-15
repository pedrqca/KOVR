import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { ApiError } from '../api/client';
import { Dialog } from './Dialog';

export function ConfirmWarningModal({
  title,
  description,
  context,
  contextLabel = 'ITEM',
  confirmLabel = 'Confirmar',
  onConfirm,
  onClose,
}: {
  title: string;
  description: string;
  context: string;
  contextLabel?: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function confirm() {
    if (submitting) return;
    setSubmitting(true);
    setErrorMessage(null);
    try {
      await onConfirm();
      onClose();
    } catch (error) {
      setErrorMessage(error instanceof ApiError
        ? `${error.title}${error.status ? ` (${error.status})` : ''}: ${error.problem?.detail ?? error.message}`
        : error instanceof Error ? error.message : 'Não foi possível concluir a operação.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      title={title}
      description={description}
      onClose={onClose}
      centered
      closeDisabled={submitting}
      className="dialog-warning"
    >
      <div className="confirm-warning-content">
        <div className="confirm-warning-icon"><AlertTriangle size={20} aria-hidden="true" /></div>
        <div className="confirm-warning-context">
          <span>{contextLabel}</span>
          <strong>{context}</strong>
        </div>
        {errorMessage && (
          <div className="confirm-warning-error" role="alert">
            <AlertTriangle size={15} aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>
      <div className="confirm-warning-actions">
        <button type="button" className="btn btn-outline" disabled={submitting} onClick={onClose}>
          Cancelar
        </button>
        <button type="button" className="btn btn-primary" disabled={submitting} onClick={() => void confirm()}>
          {submitting ? 'Aguarde...' : confirmLabel}
        </button>
      </div>
    </Dialog>
  );
}
