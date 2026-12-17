import { AnswerScores, InterviewType } from '../types';

export const SCORE_CRITERIA = ['structure', 'specificity', 'impact', 'relevance'] as const;

/** Overall 0-100 from the four 1-5 criteria (all 1s = 20, all 5s = 100). Computed here, not by the model. */
export function overallScore(scores: AnswerScores): number {
  const total = SCORE_CRITERIA.reduce((sum, key) => sum + scores[key], 0);
  return Math.round((total / (SCORE_CRITERIA.length * 5)) * 100);
}

export function clampCriterion(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return Math.min(5, Math.max(1, Math.round(value)));
}

const STOP_WORDS = new Set(
  'a an and are as at be but by can did do does for from had has have how i if in into is it its me my of on or our should so that the their them they this to was we were what when where which who why will with would you your describe tell walk through handle situation time'.split(
    ' '
  )
);

function contentWords(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 3 && !STOP_WORDS.has(w))
  );
}

const count = (text: string, re: RegExp) => (text.match(re) || []).length;
const band = (points: number) => Math.min(5, Math.max(1, 1 + points));

/**
 * Rough scores used when the AI is unavailable. Looks for the same things the
 * AI rubric asks about: an ordered structure, concrete detail, outcomes, and
 * overlap with the question's key terms.
 */
export function heuristicScores(question: string, answer: string, type: InterviewType): AnswerScores {
  const words = answer.trim().split(/\s+/).length;

  const starHits = count(answer, /\b(situation|context|task|goal|action|i (decided|started|called|reviewed|built|created|asked)|result|outcome|learned)\b/gi);
  const sequenceHits = count(answer, /\b(first|then|next|after that|finally|step|once|so that)\b/gi);
  const structure =
    band((words >= 80 ? 1 : 0) + (sequenceHits >= 2 ? 1 : 0) + Math.min(2, starHits >= 2 ? (type === 'behavioral' ? 2 : 1) : 0));

  const exampleHits = count(answer, /\b(for example|for instance|specifically|in one case|when i|at my (previous|last)|once,)\b/gi);
  const numberHits = count(answer, /\d/g) > 0 ? 1 : 0;
  const specificity = band((exampleHits > 0 ? 2 : 0) + numberHits + (words >= 120 ? 1 : 0));

  const resultHits = count(answer, /\b(result|resulted|outcome|reduced|increased|improved|saved|cut|grew|decreased|resolved|retained)\b/gi);
  const metricHits = count(answer, /(\d+\s?%|\bpercent\b|\$\s?\d|\d+\s?(hours?|days?|weeks?|minutes?|tickets?|customers?))/gi);
  const impact = band((resultHits > 0 ? 1 : 0) + (resultHits > 1 ? 1 : 0) + Math.min(2, metricHits));

  const q = contentWords(question);
  const a = contentWords(answer);
  const overlap = q.size ? [...q].filter((w) => a.has(w)).length / q.size : 0;
  const relevance = band((overlap >= 0.15 ? 1 : 0) + (overlap >= 0.3 ? 1 : 0) + (overlap >= 0.45 ? 1 : 0) + (words >= 40 ? 1 : 0));

  return { structure, specificity, impact, relevance };
}
