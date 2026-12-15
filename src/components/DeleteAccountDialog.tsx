import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, LockKeyhole, Trash2 } from 'lucide-react';
import { ApiError } from '../api/client';
import { kovrApi } from '../api/kovrApi';
import { useAuth } from '../auth/AuthContext';
import { FormFieldError } from './FormFieldError';
import { Dialog } from './Dialog';

export function DeleteAccountDialog({ onClose }: { onClose: () => void }) {
  const { accountDeleted } = useAuth();
  const navigate = useNavigate();
  const [senhaAtual, setSenhaAtual] = useState('');
  const [passwordError, setPasswordError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [isDeleting, setIsDeleting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordError(undefined);
    setFormError(undefined);

    if (!senhaAtual.trim()) {
      setPasswordError('Informe sua senha atual para confirmar.');
      return;
    }
    if (senhaAtual.length > 72) {
      setPasswordError('A senha atual deve ter no máximo 72 caracteres.');
      return;
    }

    setIsDeleting(true);
    try {
      await kovrApi.deleteMe(senhaAtual);
      accountDeleted();
      navigate('/login', { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        setPasswordError(error.fieldErrors.senhaAtual);
        setFormError(error.fieldErrors.senhaAtual ? undefined : error.message);
      } else {
        setFormError('Não foi possível excluir a conta. Tente novamente.');
      }
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Dialog
      title="Excluir conta"
      description="Esta ação é permanente e não pode ser desfeita."
      onClose={onClose}
      className="dialog-warning dialog-account-delete"
      closeDisabled={isDeleting}
    >
      <div className="account-delete-warning">
        <div className="account-delete-icon"><AlertTriangle size={20} /></div>
        <div>
          <span className="eyebrow">ZONA DE PERIGO</span>
          <p>
            A exclusão remove seus planos, sessões de treino, séries registradas e exercícios personalizados.
            Os exercícios globais do catálogo permanecem disponíveis.
          </p>
        </div>
      </div>

      {formError && <div className="confirm-warning-error" role="alert"><AlertTriangle size={15} /><span>{formError}</span></div>}

      <form className="account-delete-form" noValidate onSubmit={(event) => void submit(event)}>
        <div className="form-field">
          <label htmlFor="delete-account-password">Senha atual</label>
          <div className="auth-input-wrap">
            <LockKeyhole size={17} aria-hidden="true" />
            <input
              id="delete-account-password"
              className="form-control auth-control"
              type="password"
              name="senhaAtual"
              autoComplete="current-password"
              maxLength={72}
              autoFocus
              value={senhaAtual}
              aria-invalid={Boolean(passwordError)}
              aria-describedby={passwordError ? 'delete-account-password-error' : undefined}
              onChange={(event) => {
                setSenhaAtual(event.target.value);
                setPasswordError(undefined);
                setFormError(undefined);
              }}
            />
          </div>
          <FormFieldError id="delete-account-password-error" message={passwordError} />
        </div>

        <div className="confirm-warning-actions">
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={isDeleting}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-danger" disabled={isDeleting}>
            <Trash2 size={16} />
            <span>{isDeleting ? 'Excluindo...' : 'Excluir permanentemente'}</span>
          </button>
        </div>
      </form>
    </Dialog>
  );
}
