import ScoreBreakdown from './ScoreBreakdown';
import type { AnswerScores } from '../types';
import { CRITERIA, criterionLabels } from '../utils/session';

const sampleScores: AnswerScores = { structure: 4, specificity: 3, impact: 4, relevance: 5 };

const criterionMeaning: Record<keyof AnswerScores, string> = {
  structure: 'A clear order: the situation, what you did, then the result.',
  specificity: 'Real names, steps, tools and numbers instead of general claims.',
  impact: 'What changed because of what you did, measured where possible.',
  relevance: 'Answers the question that was actually asked, for this role.'
};

/** Labelled sample of the feedback every real answer gets, plus how the score is built. */
export default function SampleDebrief() {
  return (
    <section className="lobby-section debrief-demo" aria-labelledby="debrief-demo-heading">
      <div className="section-intro">
        <h2 id="debrief-demo-heading">Every answer comes back with a debrief.</h2>
        <p>
          Four parts of the answer are marked from 1 to 5. The server adds them up and turns the
          total into a score out of 100, so the number always matches the marks.
        </p>
        <dl className="criteria-list">
          {CRITERIA.map((criterion) => (
            <div key={criterion}>
              <dt>{criterionLabels[criterion]}</dt>
              <dd>{criterionMeaning[criterion]}</dd>
            </div>
          ))}
        </dl>
        <p className="micro-copy">
          If the AI is busy or the daily limit is reached, built-in rules score the answer instead,
          and the debrief says so.
        </p>
      </div>

      <article className="panel debrief-slip" aria-label="Sample debrief">
        <p className="slip-label">Sample answer, scored with the real rubric</p>
        <p className="slip-question">“Tell me about a time you turned around an unhappy customer.”</p>
        <blockquote className="slip-answer">
          A clinic was about to cancel after three failed data imports. I took the ticket, rebuilt
          their import template that afternoon, and checked in every day for a week. They renewed,
          and the template became our standard onboarding file.
        </blockquote>

        <ScoreBreakdown overall={80} scores={sampleScores} title="Answer score" />

        <div className="slip-notes">
          <div>
            <p className="summary-label">Worked</p>
            <p>Clear ownership and a concrete fix, finished with a result.</p>
          </div>
          <div>
            <p className="summary-label">Missing</p>
            <p>No numbers: how many records, how long the contract was.</p>
          </div>
        </div>
        <div className="followup-card">
          <p className="summary-label">Follow-up they might ask</p>
          <p>What would you have done if the new template had failed too?</p>
        </div>
      </article>
    </section>
  );
}
