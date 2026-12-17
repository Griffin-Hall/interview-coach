import type {
  AnswerScores,
  InterviewSession,
  InterviewType,
  ScoreCriterion,
  SessionRunStats
} from '../types';

export const interviewTypeLabels: Record<InterviewType, string> = {
  cs_ops: 'CS Ops',
  tech_support: 'Tech Support',
  behavioral: 'Behavioral',
  custom: 'Custom'
};

export const interviewTypeLongLabels: Record<InterviewType, string> = {
  cs_ops: 'Customer Support Operations',
  tech_support: 'Technical Support / SaaS',
  behavioral: 'Behavioral (STAR)',
  custom: 'Custom Role Interview'
};

export function formatInterviewType(type: InterviewType): string {
  return interviewTypeLongLabels[type];
}

export const CRITERIA: ScoreCriterion[] = ['structure', 'specificity', 'impact', 'relevance'];

export const criterionLabels: Record<ScoreCriterion, string> = {
  structure: 'Structure',
  specificity: 'Specifics',
  impact: 'Impact',
  relevance: 'Relevance'
};

/** One-line advice for the weakest criterion. */
export const criterionTips: Record<ScoreCriterion, string> = {
  structure: 'Give answers a clear order: situation, what you did, then the result (STAR).',
  specificity: 'Swap general statements for one real example with names, steps or tools.',
  impact: 'End with the outcome, and put a number on it where you can (time, %, customers).',
  relevance: 'Answer the exact question first, then add context; tie it back to the role.'
};

export function scoreLabel(overall: number): string {
  if (overall >= 85) return 'Excellent';
  if (overall >= 70) return 'Strong';
  if (overall >= 55) return 'Developing';
  return 'Needs work';
}

/** CSS modifier for an overall score. */
export function scoreTone(overall: number): 'good' | 'ok' | 'low' {
  if (overall >= 70) return 'good';
  if (overall >= 55) return 'ok';
  return 'low';
}

/** Drops answers that were later retried, so each question counts once, at its latest attempt. */
export function latestAttempts<T extends { questionText: string }>(exchanges: T[]): T[] {
  return exchanges.filter(
    (exchange, index) => !exchanges.slice(index + 1).some((later) => later.questionText === exchange.questionText)
  );
}

export function calculateSessionRunStats(session: InterviewSession): SessionRunStats {
  const scored = latestAttempts(session.exchanges).filter(
    (exchange): exchange is typeof exchange & { scores: AnswerScores; overall: number } =>
      !!exchange.scores && typeof exchange.overall === 'number'
  );

  const averageScore = scored.length
    ? Math.round(scored.reduce((total, exchange) => total + exchange.overall, 0) / scored.length)
    : null;

  let criteriaAverages: AnswerScores | null = null;
  let weakestCriterion: ScoreCriterion | null = null;

  if (scored.length) {
    criteriaAverages = {} as AnswerScores;
    for (const criterion of CRITERIA) {
      const sum = scored.reduce((total, exchange) => total + exchange.scores[criterion], 0);
      criteriaAverages[criterion] = Math.round((sum / scored.length) * 10) / 10;
    }
    weakestCriterion = CRITERIA.reduce((lowest, criterion) =>
      criteriaAverages![criterion] < criteriaAverages![lowest] ? criterion : lowest
    );
  }

  const fallbackDurationSeconds =
    session.createdAt && session.updatedAt
      ? Math.max(
          0,
          Math.round(
            (new Date(session.updatedAt).getTime() - new Date(session.createdAt).getTime()) / 1000
          )
        )
      : 0;

  return {
    questionsAnswered: latestAttempts(session.exchanges).length,
    averageScore,
    criteriaAverages,
    weakestCriterion,
    timeSpentSeconds: session.durationSeconds ?? fallbackDurationSeconds
  };
}

export function formatDuration(seconds: number): string {
  const safeSeconds = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(safeSeconds / 60);
  const remainingSeconds = safeSeconds % 60;

  if (minutes === 0) {
    return `${remainingSeconds}s`;
  }

  if (remainingSeconds === 0) {
    return `${minutes}m`;
  }

  return `${minutes}m ${remainingSeconds}s`;
}

export function formatSessionDate(value?: string): string {
  if (!value) {
    return 'Unknown date';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Unknown date';
  }

  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function buildSessionMarkdown(session: InterviewSession): string {
  const stats = calculateSessionRunStats(session);
  const heading = session.customRoleLabel || formatInterviewType(session.type);
  const details: string[] = [
    `**Type:** ${heading}`,
    `**Date:** ${formatSessionDate(session.createdAt)}`,
    `**Questions Answered:** ${stats.questionsAnswered}`
  ];

  if (stats.averageScore !== null) {
    details.push(`**Average Score:** ${stats.averageScore}/100 (${scoreLabel(stats.averageScore)})`);
  }
  if (stats.criteriaAverages) {
    const averages = stats.criteriaAverages;
    details.push(
      `**By Criterion:** ${CRITERIA.map((c) => `${criterionLabels[c]} ${averages[c]}/5`).join(' · ')}`
    );
  }
  if (stats.weakestCriterion) {
    details.push(`**Focus Next:** ${criterionTips[stats.weakestCriterion]}`);
  }
  details.push(`**Time Spent:** ${formatDuration(stats.timeSpentSeconds)}`);
  if (session.customQuestionMode) {
    details.push(`**Question Source:** ${session.customQuestionMode}`);
  }

  const lines: string[] = ['# AI Interview Session Summary', '', ...details, ''];

  session.exchanges.forEach((exchange, index) => {
    lines.push(
      typeof exchange.overall === 'number'
        ? `## Question ${index + 1} (${typeof exchange.previousOverall === 'number' ? `${exchange.previousOverall} → ` : ''}${exchange.overall}/100)`
        : `## Question ${index + 1}`
    );
    lines.push('');
    lines.push(`**Prompt:** ${exchange.questionText}`);
    lines.push('');
    lines.push('**Your Answer:**');
    lines.push(exchange.userAnswer);
    lines.push('');
    lines.push('**Strengths:**');
    exchange.aiStrengths.forEach((strength) => {
      lines.push(`- ${strength}`);
    });
    lines.push('');
    lines.push('**Gaps:**');
    exchange.aiGaps.forEach((gap) => {
      lines.push(`- ${gap}`);
    });
    lines.push('');
    if (exchange.delivery) {
      const { words, seconds, wpm, fillerTotal } = exchange.delivery;
      lines.push(
        `**Delivery:** ${words} words, ${formatDuration(seconds)}${wpm === null ? '' : `, ${wpm} wpm`}, ${fillerTotal} filler words`
      );
      lines.push('');
    }
    if (exchange.improvedAnswer) {
      lines.push('**Stronger version:**');
      lines.push(exchange.improvedAnswer);
      lines.push('');
    }
    lines.push(`**Follow-up:** ${exchange.aiFollowUp}`);
    lines.push('');
  });

  return lines.join('\n');
}

export function createSessionId(): string {
  return `session_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

const HISTORY_KEY = 'interview-coach:history:v1';
const HISTORY_LIMIT = 50;

/** Past sessions saved in this browser. Returns [] if storage is empty, blocked or corrupt. */
export function loadSessionHistory(): InterviewSession[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter(
          (entry): entry is InterviewSession =>
            !!entry && typeof entry === 'object' && Array.isArray((entry as InterviewSession).exchanges)
        )
      : [];
  } catch {
    return [];
  }
}

/** Saves the newest sessions; returns false if the browser refused (private mode, full storage). */
export function saveSessionHistory(sessions: InterviewSession[]): boolean {
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(sessions.slice(0, HISTORY_LIMIT)));
    return true;
  } catch {
    return false;
  }
}
