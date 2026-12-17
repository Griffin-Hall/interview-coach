import { rateLimit } from 'express-rate-limit';

const tooMany = (what: string) => ({
  error: `Too many ${what} requests. Please wait a few minutes and try again.`
});

/** All API routes: generous, just stops floods. */
export const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: tooMany('API')
});

/** Answer analysis: about one answer every 20 seconds, sustained. */
export const analysisLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: tooMany('analysis')
});

/** Custom question generation is the most expensive call. */
export const customQuestionsLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 8,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: tooMany('question generation')
});

export const speechLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: tooMany('read-aloud')
});

/** "Show me a stronger answer": one text call per click. */
export const improveLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 15,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: tooMany('stronger-answer')
});

/** Server-side transcription for browsers without built-in speech recognition. */
export const transcribeLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: tooMany('transcription')
});
