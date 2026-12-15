import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Activity, CalendarDays, Dumbbell, LayoutDashboard, Moon, NotebookTabs, Sun } from 'lucide-react';
import { KovrLogoMark } from './KovrLogoMark';
import { useTheme } from '../theme/ThemeProvider';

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
  const location = useLocation();
  const pageName = pageNames[location.pathname] ?? 'KOVR';
  const ThemeIcon = theme === 'DARK' ? Sun : Moon;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink to="/" className="brand-lockup" aria-label="KOVR — início">
          <KovrLogoMark size={44} />
          <span>
            <strong>KOVR<span className="brand-dot">.</span></strong>
            <small>DISCIPLINA GERA PROGRESSO</small>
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
            <p>O progresso é construído uma série por vez.</p>
            <div className="mantra-line"><span /></div>
          </div>
          <div className="sidebar-version">
            <span className="status-dot" />
            <span>FASE 01 · TREINO LOCAL</span>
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
            <span className="topbar-caption">DISCIPLINA GERA PROGRESSO</span>
          </div>
          <div className="topbar-actions">
            {syncError && <span className="api-warning" title={syncError}><span className="warning-dot" /> API offline</span>}
            <button type="button" className="theme-toggle" onClick={() => void toggleTheme()} aria-label={theme === 'DARK' ? 'Ativar tema claro' : 'Ativar tema escuro'} title={theme === 'DARK' ? 'Ativar tema claro' : 'Ativar tema escuro'}>
              <ThemeIcon size={17} />
              <span>{theme === 'DARK' ? 'Escuro' : 'Claro'}</span>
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
    </div>
  );
}
