import { useEffect, useRef, useState } from 'react';
import type { AnalyzeResponse, AnswerScores, DeliveryStats, ImproveAnswerResponse } from '../types';
import { CRITERIA, criterionLabels, criterionTips, scoreLabel, scoreTone } from '../utils/session';
import { ANSWER_TARGET_SECONDS, formatClock } from '../utils/delivery';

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

/** One short line on delivery: only the parts worth acting on. */
function deliveryLine(delivery: DeliveryStats): string {
  const parts = [`${delivery.words} words`];
  if (delivery.seconds > 0) {
    parts.push(delivery.seconds > ANSWER_TARGET_SECONDS ? `${formatClock(delivery.seconds)} (over 2 min)` : formatClock(delivery.seconds));
  }
  if (delivery.wpm !== null) {
    parts.push(`${delivery.wpm} wpm`);
  }
  const fillers = Object.entries(delivery.fillers)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([word, count]) => `“${word}” ×${count}`);
  parts.push(fillers.length > 0 ? `fillers: ${fillers.join(', ')}` : 'no filler words');
  return parts.join(' · ');
}

/**
 * After each answer the debrief opens as a modal: it must be acted on (next, retry or
 * follow-up) before the interview continues. It keeps to what to improve; the full
 * detail lives in the session summary.
 */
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
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    setIsDismissed(false);
  }, [feedback]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (feedback && !isDismissed && dialog && !dialog.open) {
      dialog.showModal();
    }
  }, [feedback, isDismissed]);

  if (isLoading) {
    return (
      <aside className="panel feedback-panel loading-shell">
        <div className="spinner" aria-hidden="true" />
        <p className="panel-title">Scoring your answer</p>
        <p className="muted-text">Marking the four parts and writing what to improve.</p>
      </aside>
    );
  }

  if (!feedback) {
    return (
      <aside className="panel feedback-panel empty-state">
        <h3>Your debrief opens here</h3>
        <p>Submit an answer to get a score out of 100, what to fix next and a follow-up question.</p>
      </aside>
    );
  }

  const tone = scoreTone(feedback.overall);
  const change = previous ? feedback.overall - previous.overall : 0;
  const weakest = CRITERIA.reduce((low, criterion) =>
    feedback.scores[criterion] < feedback.scores[low] ? criterion : low
  );

  return (
    <>
      <aside className="panel feedback-panel empty-state">
        <h3>
          Last answer: {feedback.overall}/100
        </h3>
        <button type="button" className="button button-primary" onClick={() => setIsDismissed(false)}>
          Open debrief
        </button>
      </aside>

      {!isDismissed ? (
        <dialog
          ref={dialogRef}
          className="debrief-dialog"
          aria-labelledby="debrief-title"
          onCancel={(event) => event.preventDefault()}
          onClose={() => setIsDismissed(true)}
        >
          <header className="debrief-head">
            <h3 id="debrief-title" tabIndex={-1} autoFocus>
              Debrief
            </h3>
            <p className={`debrief-score score-${tone}`}>
              {feedback.overall}
              <span className="score-outof">/100</span>
            </p>
            <p className={`score-tag score-tag-${tone}`}>{scoreLabel(feedback.overall)}</p>
            {previous ? (
              <p
                className={`retry-delta ${change > 0 ? 'is-up' : change < 0 ? 'is-down' : ''}`}
                aria-label="Compared with your last attempt"
              >
                {change === 0 ? `Same as last try (${previous.overall})` : `${signed(change)} points from last try (${previous.overall})`}
              </p>
            ) : null}
          </header>

          {feedback.meta?.source === 'fallback' && feedback.meta.message ? (
            <p className="notice notice-warning">{feedback.meta.message}</p>
          ) : null}

          <ul className="criteria-chips" aria-label="Scores by area, out of 5">
            {CRITERIA.map((criterion) => {
              const value = feedback.scores[criterion];
              const delta = previous?.scores ? value - previous.scores[criterion] : 0;
              return (
                <li key={criterion} className={`chip-${value >= 4 ? 'good' : value >= 3 ? 'ok' : 'low'}`}>
                  <span>{criterionLabels[criterion]}</span>
                  <strong>
                    {value}/5
                    {delta !== 0 ? <em className={delta > 0 ? 'is-up' : 'is-down'}> {signed(delta)}</em> : null}
                  </strong>
                </li>
              );
            })}
          </ul>

          <section className="debrief-block">
            <h4>Fix next</h4>
            <ul className="summary-bullets summary-bullets-warning">
              {feedback.gaps.slice(0, 2).map((gap, index) => (
                <li key={`gap_${index}`}>{gap}</li>
              ))}
            </ul>
            <p className="micro-copy">
              Weakest area, {criterionLabels[weakest]}: {criterionTips[weakest]}
            </p>
          </section>

          {feedback.strengths[0] ? (
            <section className="debrief-block">
              <h4>Keep doing</h4>
              <p>{feedback.strengths[0]}</p>
            </section>
          ) : null}

          {delivery ? <p className="debrief-delivery">{deliveryLine(delivery)}</p> : null}

          <section className="debrief-block stronger-answer">
            {improved ? (
              <>
                <h4>Stronger version</h4>
                <blockquote className="slip-answer">{improved.improvedAnswer}</blockquote>
                <p className="micro-copy">
                  Words in [brackets] are placeholders for your real details. Check every claim is true before you use it.
                </p>
              </>
            ) : (
              <button type="button" className="text-button" onClick={onImprove} disabled={isImproving}>
                {isImproving ? 'Writing a stronger answer…' : 'Show me a stronger answer'}
              </button>
            )}
            {improveError ? <p className="inline-feedback inline-feedback-error">{improveError}</p> : null}
          </section>

          <section className="followup-card">
            <p className="summary-label">They might ask next</p>
            <p>{feedback.followUp}</p>
          </section>

          <div className="debrief-actions">
            <button type="button" className="button button-secondary" onClick={onRetry}>
              Try again
            </button>
            <button type="button" className="button button-secondary" onClick={onAnswerFollowUp}>
              Answer the follow-up
            </button>
            <button type="button" className="button button-primary" onClick={onNextQuestion}>
              {hasMoreQuestions ? 'Next question' : 'Finish interview'}
            </button>
          </div>
        </dialog>
      ) : null}
    </>
  );
}
