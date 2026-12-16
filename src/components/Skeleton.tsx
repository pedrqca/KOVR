import type { ReactNode } from 'react';

export function SkeletonBlock({ className = '' }: { className?: string }) {
  return <span className={`skeleton-block ${className}`} aria-hidden="true" />;
}

function SkeletonPage({ children }: { children: ReactNode }) {
  return <div className="skeleton-page" role="status" aria-label="Carregando conteúdo" aria-busy="true">{children}</div>;
}

function PageHeadingSkeleton({ withAction = false }: { withAction?: boolean }) {
  return (
    <div className="page-heading skeleton-page-heading" aria-hidden="true">
      <div className="skeleton-heading-copy">
        <SkeletonBlock className="skeleton-kicker" />
        <SkeletonBlock className="skeleton-heading-title" />
        <SkeletonBlock className="skeleton-heading-description" />
      </div>
      {withAction && <SkeletonBlock className="skeleton-heading-action" />}
    </div>
  );
}

export function AppSkeleton() {
  return (
    <div className="skeleton-app" role="status" aria-label="Preparando o KOVR" aria-busy="true">
      <div className="skeleton-app-card">
        <SkeletonBlock className="skeleton-app-mark" />
        <SkeletonBlock className="skeleton-app-title" />
        <SkeletonBlock className="skeleton-app-copy" />
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <SkeletonPage>
      <PageHeadingSkeleton withAction />
      <section className="metric-grid" aria-hidden="true">
        {Array.from({ length: 4 }, (_, index) => (
          <div className="metric-card skeleton-card" key={index}>
            <div className="skeleton-metric-top"><SkeletonBlock className="skeleton-line-short" /><SkeletonBlock className="skeleton-icon" /></div>
            <SkeletonBlock className="skeleton-metric-value" />
            <SkeletonBlock className="skeleton-line-medium skeleton-metric-foot" />
          </div>
        ))}
      </section>
      <div className="dashboard-grid" aria-hidden="true">
        <section className="panel skeleton-panel">
          <div className="skeleton-section-heading"><SkeletonBlock className="skeleton-section-title" /><SkeletonBlock className="skeleton-line-short" /></div>
          {Array.from({ length: 4 }, (_, index) => (
            <div className="skeleton-activity-row" key={index}>
              <SkeletonBlock className="skeleton-activity-date" />
              <div className="skeleton-activity-copy"><SkeletonBlock className="skeleton-line-medium" /><SkeletonBlock className="skeleton-line-short" /></div>
              <SkeletonBlock className="skeleton-line-short" />
            </div>
          ))}
        </section>
        <section className="panel skeleton-panel skeleton-quick-panel">
          <SkeletonBlock className="skeleton-kicker" />
          <SkeletonBlock className="skeleton-quick-title" />
          <SkeletonBlock className="skeleton-line-wide" />
          <SkeletonBlock className="skeleton-control" />
          <SkeletonBlock className="skeleton-control skeleton-control-short" />
        </section>
      </div>
    </SkeletonPage>
  );
}

export function PlansSkeleton() {
  return (
    <SkeletonPage>
      <PageHeadingSkeleton withAction />
      <div className="plan-summary-strip skeleton-summary-strip" aria-hidden="true">
        <div><SkeletonBlock className="skeleton-kicker" /><SkeletonBlock className="skeleton-summary-number" /></div>
        <div className="strip-divider" />
        <div><SkeletonBlock className="skeleton-kicker" /><SkeletonBlock className="skeleton-summary-number" /></div>
        <div className="strip-spacer" />
        <SkeletonBlock className="skeleton-line-medium" />
      </div>
      <section className="plans-grid" aria-hidden="true">
        {Array.from({ length: 4 }, (_, index) => (
          <article className="plan-card skeleton-card skeleton-plan-card" key={index}>
            <div className="skeleton-plan-top"><SkeletonBlock className="skeleton-kicker" /><SkeletonBlock className="skeleton-actions" /></div>
            <SkeletonBlock className="skeleton-plan-title" />
            <SkeletonBlock className="skeleton-line-wide" />
            <div className="skeleton-plan-meta"><SkeletonBlock className="skeleton-line-short" /><SkeletonBlock className="skeleton-line-short" /></div>
            {Array.from({ length: 3 }, (_, row) => <SkeletonBlock className="skeleton-plan-row" key={row} />)}
          </article>
        ))}
      </section>
    </SkeletonPage>
  );
}

export function ExercisesSkeleton() {
  return (
    <SkeletonPage>
      <PageHeadingSkeleton withAction />
      <section className="exercise-filters panel skeleton-filters" aria-hidden="true">
        <div><SkeletonBlock className="skeleton-line-medium" /><SkeletonBlock className="skeleton-control" /></div>
        <div><SkeletonBlock className="skeleton-line-short" /><SkeletonBlock className="skeleton-control" /></div>
      </section>
      <div className="exercise-list-summary" aria-hidden="true"><SkeletonBlock className="skeleton-line-short" /><SkeletonBlock className="skeleton-line-medium" /></div>
      <section className="exercise-catalog-grid" aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => (
          <article className="panel exercise-catalog-card skeleton-card skeleton-exercise-card" key={index}>
            <div className="skeleton-exercise-top"><SkeletonBlock className="skeleton-icon" /><SkeletonBlock className="skeleton-badge" /></div>
            <SkeletonBlock className="skeleton-plan-title" />
            <SkeletonBlock className="skeleton-line-short" />
            <SkeletonBlock className="skeleton-line-wide skeleton-exercise-description" />
          </article>
        ))}
      </section>
    </SkeletonPage>
  );
}

export function HistorySkeleton() {
  return (
    <SkeletonPage>
      <PageHeadingSkeleton withAction />
      <div className="history-overview" aria-hidden="true">
        {Array.from({ length: 3 }, (_, index) => (
          <div className="history-overview-card skeleton-card" key={index}>
            <SkeletonBlock className="skeleton-icon" />
            <div className="skeleton-history-overview-copy"><SkeletonBlock className="skeleton-summary-number" /><SkeletonBlock className="skeleton-line-medium" /></div>
          </div>
        ))}
      </div>
      <div className="history-layout" aria-hidden="true">
        <section className="panel skeleton-panel skeleton-calendar">
          <div className="skeleton-section-heading"><SkeletonBlock className="skeleton-section-title" /><SkeletonBlock className="skeleton-icon" /></div>
          <div className="skeleton-calendar-grid">{Array.from({ length: 42 }, (_, index) => <SkeletonBlock key={index} />)}</div>
          <SkeletonBlock className="skeleton-line-wide skeleton-calendar-foot" />
        </section>
        <section className="panel skeleton-panel skeleton-history-list">
          <div className="skeleton-section-heading"><SkeletonBlock className="skeleton-section-title" /><SkeletonBlock className="skeleton-line-short" /></div>
          {Array.from({ length: 5 }, (_, index) => <SkeletonBlock className="skeleton-history-row" key={index} />)}
        </section>
      </div>
    </SkeletonPage>
  );
}

export function SessionSkeleton() {
  return (
    <SkeletonPage>
      <PageHeadingSkeleton withAction />
      <section className="panel skeleton-session-progress" aria-hidden="true">
        <SkeletonBlock className="skeleton-line-medium" />
        <SkeletonBlock className="skeleton-progress-track" />
      </section>
      <div className="active-session-grid" aria-hidden="true">
        <section className="panel skeleton-session-entry">
          <SkeletonBlock className="skeleton-section-title" />
          <SkeletonBlock className="skeleton-control" />
          <SkeletonBlock className="skeleton-control" />
          <SkeletonBlock className="skeleton-control" />
          <SkeletonBlock className="skeleton-control" />
        </section>
        <section className="panel skeleton-session-exercises">
          <div className="skeleton-section-heading"><SkeletonBlock className="skeleton-section-title" /><SkeletonBlock className="skeleton-line-short" /></div>
          {Array.from({ length: 3 }, (_, index) => (
            <div className="skeleton-session-exercise" key={index}>
              <SkeletonBlock className="skeleton-icon" />
              <div><SkeletonBlock className="skeleton-line-medium" /><SkeletonBlock className="skeleton-line-short" /></div>
            </div>
          ))}
        </section>
      </div>
    </SkeletonPage>
  );
}

export function HistoryDetailSkeleton() {
  return (
    <div className="skeleton-detail-panel" role="status" aria-label="Carregando detalhes da sessão" aria-busy="true">
      <div className="skeleton-section-heading"><SkeletonBlock className="skeleton-section-title" /><SkeletonBlock className="skeleton-icon" /></div>
      <SkeletonBlock className="skeleton-line-medium skeleton-detail-meta" />
      <div className="history-detail-exercises" aria-hidden="true">
        {Array.from({ length: 4 }, (_, index) => (
          <div className="skeleton-detail-exercise" key={index}>
            <SkeletonBlock className="skeleton-line-wide" />
            <div><SkeletonBlock className="skeleton-set-chip" /><SkeletonBlock className="skeleton-set-chip" /><SkeletonBlock className="skeleton-set-chip" /></div>
          </div>
        ))}
      </div>
    </div>
  );
}
