import type { DeliveryStats } from '../types';

/** Common filler words and phrases, matched as whole words. */
const FILLERS = ['um', 'uh', 'erm', 'like', 'you know', 'basically', 'actually', 'literally', 'sort of', 'kind of', 'i mean'];

/** A comfortable interview answer is about 1-2 minutes. */
export const ANSWER_TARGET_SECONDS = 120;

/** Spoken pace (words per minute) that sounds clear in an interview. */
export const PACE_RANGE = { slow: 110, fast: 170 };

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Counts words, fillers and pace for one answer. Pure and deterministic. */
export function deliveryStats(answer: string, seconds: number, spokenSeconds: number): DeliveryStats {
  const text = answer.toLowerCase();
  const words = (text.match(/[a-z0-9']+/g) ?? []).length;
  const fillers: Record<string, number> = {};

  for (const filler of FILLERS) {
    const count = (text.match(new RegExp(`\\b${escape(filler)}\\b`, 'g')) ?? []).length;
    if (count > 0) fillers[filler] = count;
  }

  // "like" is often a real verb ("I'd like to"), so only count it when set off by a comma.
  if (fillers.like) {
    const fillerLike = (text.match(/(?<=,\s*)like\b|\blike(?=\s*,)/g) ?? []).length;
    if (fillerLike > 0) fillers.like = fillerLike;
    else delete fillers.like;
  }

  const spoken = spokenSeconds >= 5;
  return {
    words,
    seconds: Math.max(0, Math.round(seconds)),
    wpm: spoken ? Math.round((words / spokenSeconds) * 60) : null,
    spoken,
    fillerTotal: Object.values(fillers).reduce((sum, count) => sum + count, 0),
    fillers
  };
}

export function paceLabel(wpm: number): string {
  if (wpm < PACE_RANGE.slow) return 'A little slow';
  if (wpm > PACE_RANGE.fast) return 'A little fast';
  return 'Clear pace';
}

/** 84 -> "1:24" */
export function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
}
