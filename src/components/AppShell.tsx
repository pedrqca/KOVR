import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Activity, CalendarDays, Dumbbell, LayoutDashboard, LogOut, Moon, NotebookTabs, Sun, UserRoundX } from 'lucide-react';
import { KovrLogoMark } from './KovrLogoMark';
import { DeleteAccountDialog } from './DeleteAccountDialog';
import { useTheme } from '../theme/ThemeProvider';
import { useAuth } from '../auth/AuthContext';
import { useToast } from './ToastProvider';

const navigation = [
  { to: '/', label: 'Visão geral', icon: LayoutDashboard, end: true },
  { to: '/plans', label: 'Planos', icon: Dumbbell, end: false },
  { to: '/session', label: 'Treino ativo', icon: Activity, end: false },
  { to: '/exercises', label: 'Exercícios', icon: NotebookTabs, end: false },
  { to: '/history', label: 'Histórico', icon: CalendarDays, end: false },
];

const pageNames: Record<string, string> = {
  '/': 'PAINEL DE CONTROLE',
  '/plans': 'PLANEJAMENTO',
  '/session': 'EM MOVIMENTO',
  '/exercises': 'CATÁLOGO DE EXERCÍCIOS',
  '/history': 'SEU HISTÓRICO',
};

export function AppShell() {
  const { theme, toggleTheme, syncError } = useTheme();
  const { user, logout } = useAuth();
  const { notify } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [isDeleteAccountOpen, setIsDeleteAccountOpen] = useState(false);
  const pageName = pageNames[location.pathname] ?? 'KOVR';
  const ThemeIcon = theme === 'DARK' ? Sun : Moon;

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
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink to="/" className="brand-lockup" aria-label="KOVR — início">
          <KovrLogoMark size={44} />
          <span>
            <strong>KOVR<span className="brand-dot">.</span></strong>
            <small>SEM RUÍDO. SÓ TREINO.</small>
          </span>
        </NavLink>

        <div className="sidebar-section-label">ESPAÇO DE TREINO</div>
        <nav className="sidebar-nav" aria-label="Navegação principal">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}>
              <Icon size={19} strokeWidth={1.8} />
              <span>{label}</span>
              {to === '/session' && <span className="nav-live-dot" />}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-mantra">
            <span className="eyebrow">CONSTÂNCIA ACIMA DE TUDO</span>
            <p>Sem ruído. Só treino.</p>
            <div className="mantra-line"><span /></div>
          </div>
          <div className="sidebar-version">
            <span className="status-dot" />
            <span>FASE 02 · CONTA ATIVA</span>
          </div>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="mobile-brand">
            <KovrLogoMark size={35} />
            <strong>KOVR<span className="brand-dot">.</span></strong>
          </div>
          <div className="topbar-context">
            <span className="eyebrow">{pageName}</span>
            <span className="topbar-separator">/</span>
            <span className="topbar-caption">SEM RUÍDO. SÓ TREINO.</span>
          </div>
          <div className="topbar-actions">
            {syncError && <span className="api-warning" title={syncError}><span className="warning-dot" /> API offline</span>}
            <button type="button" className="theme-toggle" onClick={() => void toggleTheme()} aria-label={theme === 'DARK' ? 'Ativar tema claro' : 'Ativar tema escuro'} title={theme === 'DARK' ? 'Ativar tema claro' : 'Ativar tema escuro'}>
              <ThemeIcon size={17} />
              <span>{theme === 'DARK' ? 'Escuro' : 'Claro'}</span>
            </button>
            <span className="current-user-email" title={user?.email}>{user?.email}</span>
            <button
              type="button"
              className="account-delete-trigger"
              onClick={() => setIsDeleteAccountOpen(true)}
              aria-label="Excluir conta"
              title="Excluir conta"
            >
              <UserRoundX size={17} />
              <span>Excluir conta</span>
            </button>
            <button type="button" className="logout-button" onClick={() => void handleLogout()} aria-label="Sair da conta" title="Sair da conta">
              <LogOut size={17} />
              <span>Sair</span>
            </button>
            <div className="avatar-mark">
              <img src="/kovr-logo.png" alt="Logo KOVR" />
            </div>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>

      <nav className="mobile-nav" aria-label="Navegação mobile">
        {navigation.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `mobile-nav-link ${isActive ? 'mobile-nav-active' : ''}`}>
            <span className="mobile-nav-icon"><Icon size={19} strokeWidth={1.8} /></span>
            <span>{label === 'Visão geral' ? 'Início' : label === 'Treino ativo' ? 'Treino' : label}</span>
          </NavLink>
        ))}
      </nav>

      {isDeleteAccountOpen && (
        <DeleteAccountDialog onClose={() => setIsDeleteAccountOpen(false)} />
      )}
    </div>
  );
}
