import type { AnswerScores } from '../types';
import { CRITERIA, criterionLabels, scoreLabel, scoreTone } from '../utils/session';

interface ScoreBreakdownProps {
  overall: number;
  scores: AnswerScores;
  /** Heading above the number, e.g. "Answer score" or "Session average". */
  title: string;
}

/** Overall 0-100 score with a 1-5 bar for each criterion. */
export default function ScoreBreakdown({ overall, scores, title }: ScoreBreakdownProps) {
  const tone = scoreTone(overall);

  return (
    <section className="score-breakdown" aria-label={`${title}: ${overall} out of 100`}>
      <div className="score-overall">
        <p className="summary-label">{title}</p>
        <p className={`score-number score-${tone}`}>
          {overall}
          <span className="score-outof">/100</span>
        </p>
        <p className={`score-tag score-tag-${tone}`}>{scoreLabel(overall)}</p>
      </div>

      <ul className="score-criteria">
        {CRITERIA.map((criterion) => {
          const value = scores[criterion];
          return (
            <li key={criterion} className="score-criterion">
              <span className="score-criterion-label">{criterionLabels[criterion]}</span>
              <span className="score-track" aria-hidden="true">
                <span
                  className={`score-fill score-fill-${value >= 4 ? 'good' : value >= 3 ? 'ok' : 'low'}`}
                  style={{ width: `${(value / 5) * 100}%` }}
                />
              </span>
              <span className="score-criterion-value">{Number.isInteger(value) ? value : value.toFixed(1)}/5</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
