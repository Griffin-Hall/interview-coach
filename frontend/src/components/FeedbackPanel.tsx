import type { AnalyzeResponse } from '../types';
import ScoreBreakdown from './ScoreBreakdown';

interface FeedbackPanelProps {
  feedback: AnalyzeResponse | null;
  isLoading: boolean;
  onNextQuestion: () => void;
  onAnswerFollowUp: () => void;
  hasMoreQuestions: boolean;
}

export default function FeedbackPanel({
  feedback,
  isLoading,
  onNextQuestion,
  onAnswerFollowUp,
  hasMoreQuestions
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

      <ScoreBreakdown overall={feedback.overall} scores={feedback.scores} title="Answer score" />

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

      <section className="feedback-section followup-card">
        <p className="summary-label">Follow-up question</p>
        <p>{feedback.followUp}</p>
      </section>

      <div className="feedback-actions">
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
