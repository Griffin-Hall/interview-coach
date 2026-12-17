import type { InterviewSession } from '../types';
import {
  calculateSessionRunStats,
  formatSessionDate,
  interviewTypeLongLabels,
  scoreTone
} from '../utils/session';
import ProgressChart from './ProgressChart';

interface HistoryViewProps {
  sessions: InterviewSession[];
  onBack: () => void;
  onOpenSession: (session: InterviewSession) => void;
  onClearHistory: () => void;
}

export default function HistoryView({
  sessions,
  onBack,
  onOpenSession,
  onClearHistory
}: HistoryViewProps) {
  return (
    <section className="history-layout fade-in">
      <header className="history-header">
        <div>
          <h2 className="panel-title">Visitor log</h2>
          <p className="muted-text">Saved in this browser only. Nothing is stored on our server.</p>
        </div>

        <div className="action-row">
          {sessions.length > 0 ? (
            <button
              type="button"
              className="button button-ghost"
              onClick={() => {
                if (window.confirm('Delete all saved interviews from this browser?')) {
                  onClearHistory();
                }
              }}
            >
              Clear history
            </button>
          ) : null}
          <button type="button" className="button button-secondary" onClick={onBack}>
            Back to start
          </button>
        </div>
      </header>

      {sessions.length === 0 ? (
        <article className="panel empty-state">
          <h3>No interviews yet</h3>
          <p>Finished interviews appear here, with their scores, so you can track your progress.</p>
        </article>
      ) : (
        <>
        <article className="panel">
          <ProgressChart sessions={sessions} />
        </article>
        <div className="history-list">
          {sessions.map((session) => (
            <article key={session.id} className="panel history-item" data-track={session.type}>
              <div>
                <p className="history-type">
                  {session.customRoleLabel || interviewTypeLongLabels[session.type]}
                </p>
                <p className="muted-text">{formatSessionDate(session.updatedAt || session.createdAt)}</p>
                <p className="micro-copy">
                  {session.exchanges.length} answer{session.exchanges.length === 1 ? '' : 's'}
                  {(() => {
                    const average = calculateSessionRunStats(session).averageScore;
                    return average === null ? null : (
                      <>
                        {' · '}
                        <span className={`score-${scoreTone(average)}`}>Average {average}/100</span>
                      </>
                    );
                  })()}
                </p>
              </div>

              <button
                type="button"
                className="button button-secondary"
                onClick={() => onOpenSession(session)}
              >
                Open summary
              </button>
            </article>
          ))}
        </div>
        </>
      )}
    </section>
  );
}
