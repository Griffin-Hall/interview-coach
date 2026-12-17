import type { AnalyzeResponse, AnswerScores, DeliveryStats, ImproveAnswerResponse } from '../types';
import ScoreBreakdown from './ScoreBreakdown';
import DeliveryCard from './DeliveryCard';
import { CRITERIA, criterionLabels } from '../utils/session';

interface FeedbackPanelProps {
  feedback: AnalyzeResponse | null;
  isLoading: boolean;
  onNextQuestion: () => void;
  onAnswerFollowUp: () => void;
  hasMoreQuestions: boolean;
  delivery: DeliveryStats | null;
  /** Score of the previous attempt, when this answer was a retry. */
  previous: { overall: number; scores?: AnswerScores } | null;
  onRetry: () => void;
  onImprove: () => void;
  improved: ImproveAnswerResponse | null;
  isImproving: boolean;
  improveError: string | null;
}

const signed = (value: number) => (value > 0 ? `+${value}` : String(value));

export default function FeedbackPanel({
  feedback,
  isLoading,
  onNextQuestion,
  onAnswerFollowUp,
  hasMoreQuestions,
  delivery,
  previous,
  onRetry,
  onImprove,
  improved,
  isImproving,
  improveError
}: FeedbackPanelProps) {
  if (isLoading) {
    return (
      <aside className="panel feedback-panel loading-shell">
        <div className="spinner" aria-hidden="true" />
        <p className="panel-title">Scoring your answer</p>
        <p className="muted-text">Marking the four parts and writing what worked, what was missing and a follow-up.</p>
      </aside>
    );
  }

  if (!feedback) {
    return (
      <aside className="panel feedback-panel empty-state">
        <h3>Your debrief prints here</h3>
        <p>Submit an answer to get a score out of 100, what worked, what was missing and a follow-up question.</p>
      </aside>
    );
  }

  const change = previous ? feedback.overall - previous.overall : 0;

  return (
    <aside className="panel feedback-panel slide-up">
      <header className="feedback-header">
        <h3>Debrief</h3>
      </header>

      {feedback.meta?.source === 'fallback' && feedback.meta.message ? (
        <div className="notice notice-warning">
          <p>{feedback.meta.message}</p>
        </div>
      ) : null}

      {previous ? (
        <section className="retry-compare" aria-label="Compared with your last attempt">
          <p className="retry-compare-total">
            <span className="retry-before">{previous.overall}</span>
            <span aria-hidden="true" className="retry-arrow">→</span>
            <span className="visually-hidden"> to </span>
            <span className="retry-after">{feedback.overall}</span>
            <span className={`retry-delta ${change > 0 ? 'is-up' : change < 0 ? 'is-down' : ''}`}>
              {change === 0 ? 'No change' : `${signed(change)} points`}
            </span>
          </p>
          {previous.scores ? (
            <ul className="retry-criteria">
              {CRITERIA.map((criterion) => {
                const delta = feedback.scores[criterion] - (previous.scores as AnswerScores)[criterion];
                return (
                  <li key={criterion}>
                    {criterionLabels[criterion]}{' '}
                    <strong className={delta > 0 ? 'is-up' : delta < 0 ? 'is-down' : ''}>
                      {delta === 0 ? '=' : signed(delta)}
                    </strong>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </section>
      ) : null}

      <ScoreBreakdown overall={feedback.overall} scores={feedback.scores} title="Answer score" />

      {delivery ? <DeliveryCard delivery={delivery} /> : null}

      <section className="feedback-section">
        <p className="summary-label">Worked</p>
        <ul className="summary-bullets summary-bullets-positive">
          {feedback.strengths.map((strength, index) => (
            <li key={`strength_${index}`}>{strength}</li>
          ))}
        </ul>
      </section>

      <section className="feedback-section">
        <p className="summary-label">Missing</p>
        <ul className="summary-bullets summary-bullets-warning">
          {feedback.gaps.map((gap, index) => (
            <li key={`gap_${index}`}>{gap}</li>
          ))}
        </ul>
      </section>

      <section className="feedback-section stronger-answer">
        {improved ? (
          <>
            <p className="summary-label">A stronger version of your answer</p>
            <blockquote className="slip-answer">{improved.improvedAnswer}</blockquote>
            <ul className="summary-bullets summary-bullets-positive">
              {improved.changes.map((note, index) => (
                <li key={`change_${index}`}>{note}</li>
              ))}
            </ul>
            <p className="micro-copy">Words in [brackets] are placeholders for your real details. Check every claim is true before you use it.</p>
          </>
        ) : (
          <button type="button" className="button button-secondary" onClick={onImprove} disabled={isImproving}>
            {isImproving ? 'Writing a stronger answer…' : 'Show me a stronger answer'}
          </button>
        )}
        {improveError ? <p className="inline-feedback inline-feedback-error">{improveError}</p> : null}
      </section>

      <section className="feedback-section followup-card">
        <p className="summary-label">Follow-up question</p>
        <p>{feedback.followUp}</p>
      </section>

      <div className="feedback-actions">
        <button type="button" className="button button-secondary" onClick={onRetry}>
          Try this question again
        </button>
        <button type="button" className="button button-secondary" onClick={onAnswerFollowUp}>
          Answer the follow-up
        </button>
        <button type="button" className="button button-primary" onClick={onNextQuestion}>
          {hasMoreQuestions ? 'Next question' : 'Finish interview'}
        </button>
      </div>
    </aside>
  );
}
