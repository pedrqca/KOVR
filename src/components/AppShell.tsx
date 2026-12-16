import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Activity, CalendarDays, Dumbbell, LayoutDashboard, NotebookTabs, Settings } from 'lucide-react';
import { KovrLogoMark } from './KovrLogoMark';
import { useTheme } from '../theme/ThemeProvider';
import { useLayoutEffect } from 'react';


const primaryNavigation = [
  { to: '/', label: 'Visão geral', icon: LayoutDashboard, end: true },
  { to: '/plans', label: 'Planos', icon: Dumbbell, end: false },
  { to: '/session', label: 'Treino ativo', icon: Activity, end: false },
  { to: '/exercises', label: 'Exercícios', icon: NotebookTabs, end: false },
  { to: '/history', label: 'Histórico', icon: CalendarDays, end: false },
];
const navigation = [
  ...primaryNavigation,
  { to: '/configuracoes', label: 'Configurações', icon: Settings, end: false },
];

const pageNames: Record<string, string> = {
  '/': 'PAINEL DE CONTROLE',
  '/plans': 'PLANEJAMENTO',
  '/session': 'EM MOVIMENTO',
  '/exercises': 'CATÁLOGO DE EXERCÍCIOS',
  '/history': 'SEU HISTÓRICO',
  '/configuracoes': 'CONTA E PREFERÊNCIAS',
};

export function AppShell() {
  const { syncError } = useTheme();
  const location = useLocation();
  const pageName = pageNames[location.pathname] ?? 'KOVR';

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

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
            <NavLink
              to="/configuracoes"
              className={({ isActive }) => `mobile-settings-link ${isActive ? 'mobile-settings-link-active' : ''}`}
              aria-label="Configurações da conta"
              title="Configurações da conta"
            >
              <Settings size={19} strokeWidth={1.9} />
            </NavLink>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>

      <nav className="mobile-nav" aria-label="Navegação mobile">
        {primaryNavigation.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `mobile-nav-link ${isActive ? 'mobile-nav-active' : ''}`}>
            <span className="mobile-nav-icon"><Icon size={19} strokeWidth={1.8} /></span>
            <span>{label === 'Visão geral' ? 'Início' : label === 'Treino ativo' ? 'Treino' : label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
