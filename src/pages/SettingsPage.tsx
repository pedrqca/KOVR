import { useState } from 'react';
import { LogOut, Moon, ShieldAlert, Sun, Trash2, UserRound } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { DeleteAccountDialog } from '../components/DeleteAccountDialog';
import { useToast } from '../components/ToastProvider';
import { useTheme } from '../theme/ThemeProvider';
import type { ThemePreference } from '../types/api';
import { useNavigate } from 'react-router-dom';
import { SkeletonBlock } from '../components/Skeleton';

export function SettingsPage() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme, isLoading: isThemeLoading, syncError } = useTheme();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [isThemeUpdating, setIsThemeUpdating] = useState(false);
  const [isDeleteAccountOpen, setIsDeleteAccountOpen] = useState(false);

  const selectTheme = async (preference: ThemePreference) => {
    if (preference === theme || isThemeUpdating) return;
    setIsThemeUpdating(true);
    try {
      await toggleTheme();
    } finally {
      setIsThemeUpdating(false);
    }
  };

  const handleLogout = async () => {
    const result = await logout();
    if (result.serverRevoked) {
      notify('Sessão encerrada com segurança.', 'success');
    } else {
      notify('Você saiu neste dispositivo, mas não foi possível revogar o token no servidor.', 'error');
    }
    navigate('/login', { replace: true });
  };

  return (
    <div className="settings-page">
      <div className="page-heading">
        <div>
          <div className="page-kicker">CONTA · PREFERÊNCIAS</div>
          <h1>Configurações</h1>
          <p>Gerencie sua conta e personalize sua experiência no KOVR.</p>
        </div>
      </div>

      <div className="settings-stack">
        <section className="panel settings-card" aria-labelledby="settings-account-title">
          <div className="settings-card-heading">
            <div className="settings-card-icon"><UserRound size={19} /></div>
            <div>
              <span className="eyebrow">SESSÃO ATUAL</span>
              <h2 id="settings-account-title">Conta conectada</h2>
            </div>
          </div>
          <div className="settings-account-row">
            <div className="settings-account-email">
              <span>E-mail da conta</span>
              <strong>{user?.email ?? 'Conta autenticada'}</strong>
            </div>
            <button type="button" className="btn btn-outline settings-logout-button" onClick={() => void handleLogout()}>
              <LogOut size={16} />
              <span>Sair da conta</span>
            </button>
          </div>
        </section>

        <section className="panel settings-card" aria-labelledby="settings-appearance-title">
          <div className="settings-card-heading">
            <div className="settings-card-icon"><Sun size={19} /></div>
            <div>
              <span className="eyebrow">EXPERIÊNCIA VISUAL</span>
              <h2 id="settings-appearance-title">Aparência</h2>
              <p>Escolha o tema que prefere usar.</p>
            </div>
          </div>
          {isThemeLoading ? (
            <div className="theme-choice-group skeleton-theme-choice" role="status" aria-label="Carregando preferências de aparência" aria-busy="true">
              <div className="theme-choice"><SkeletonBlock className="skeleton-icon" /><span><SkeletonBlock className="skeleton-line-short" /><SkeletonBlock className="skeleton-line-short" /></span></div>
              <div className="theme-choice"><SkeletonBlock className="skeleton-icon" /><span><SkeletonBlock className="skeleton-line-short" /><SkeletonBlock className="skeleton-line-short" /></span></div>
            </div>
          ) : (
            <div className="theme-choice-group" role="group" aria-label="Tema do site">
              <button
                type="button"
                className={`theme-choice ${theme === 'DARK' ? 'theme-choice-active' : ''}`}
                aria-pressed={theme === 'DARK'}
                disabled={isThemeLoading || isThemeUpdating}
                onClick={() => void selectTheme('DARK')}
              >
                <Moon size={18} />
                <span><strong>Escuro</strong><small>DARK</small></span>
              </button>
              <button
                type="button"
                className={`theme-choice ${theme === 'LIGHT' ? 'theme-choice-active' : ''}`}
                aria-pressed={theme === 'LIGHT'}
                disabled={isThemeLoading || isThemeUpdating}
                onClick={() => void selectTheme('LIGHT')}
              >
                <Sun size={18} />
                <span><strong>Claro</strong><small>LIGHT</small></span>
              </button>
            </div>
          )}
          {syncError && <p className="settings-sync-error" role="status">{syncError}</p>}
        </section>

        <section className="panel settings-card settings-danger-card" aria-labelledby="settings-danger-title">
          <div className="settings-card-heading">
            <div className="settings-card-icon settings-danger-icon"><ShieldAlert size={19} /></div>
            <div>
              <span className="eyebrow">AÇÕES IRREVERSÍVEIS</span>
              <h2 id="settings-danger-title">Zona de perigo</h2>
              <p>Excluir a conta apaga permanentemente seus dados de treino e exercícios personalizados.</p>
            </div>
          </div>
          <div className="settings-danger-actions">
            <span>Esta ação não pode ser desfeita.</span>
            <button type="button" className="btn btn-danger" onClick={() => setIsDeleteAccountOpen(true)}>
              <Trash2 size={16} />
              <span>Excluir conta</span>
            </button>
          </div>
        </section>
      </div>

      {isDeleteAccountOpen && (
        <DeleteAccountDialog onClose={() => setIsDeleteAccountOpen(false)} />
      )}
    </div>
  );
}
