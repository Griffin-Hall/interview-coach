import type { InterviewType, VisitStats } from '../types';
import { interviewTypeLabels } from '../utils/session';

interface VisitStatsWidgetProps {
  stats: VisitStats;
  className?: string;
}

export default function VisitStatsWidget({ stats, className }: VisitStatsWidgetProps) {
  const perTypeSummary = Object.entries(stats.perType)
    .filter(([, count]) => count > 0)
    .map(([type, count]) => `${count} ${interviewTypeLabels[type as InterviewType]}`)
    .join(' · ');

  const startedAt = new Date(stats.startedAt).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <section className={`visit-stats ${className ?? ''}`.trim()} aria-label="This visit">
      <p className="visit-stats-title">
        This visit{perTypeSummary ? <span className="visit-stats-detail"> · {perTypeSummary}</span> : null}
      </p>

      <div className="stats-row">
        <div className="metric-chip">
          <span className="metric-label">Questions asked</span>
          <span className="metric-value">{stats.questionsAsked}</span>
        </div>
        <div className="metric-chip">
          <span className="metric-label">Answers scored</span>
          <span className="metric-value">{stats.answersAnalyzed}</span>
        </div>
      </div>

      <p className="micro-copy">Since {startedAt}. Resets when you start a new interview or refresh.</p>
    </section>
  );
}
