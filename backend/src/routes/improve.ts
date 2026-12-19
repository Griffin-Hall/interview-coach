import { Request, Response, Router } from 'express';
import { consumeAICall } from '../utils/aiBudget';

const router = Router();
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';
const DEFAULT_OPENAI_MODEL = 'gpt-6-luna';
/** GPT-6 Luna defaults to medium reasoning; none keeps GPT-4.x-style latency and allows temperature. */
const DEFAULT_REASONING_EFFORT = 'none';
const MAX_QUESTION_CHARS = 600;
const MAX_ANSWER_CHARS = 4000;
const MIN_ANSWER_CHARS = 20;

const improveJsonSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['hasConcreteExample', 'improvedAnswer', 'changes'],
  properties: {
    hasConcreteExample: { type: 'boolean' },
    improvedAnswer: { type: 'string', minLength: 1 },
    changes: { type: 'array', minItems: 2, maxItems: 3, items: { type: 'string' } }
  }
} as const;

interface ChatCompletion {
  choices?: Array<{ message?: { content?: string | null } }>;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

// POST /api/improve-answer - rewrite the candidate's answer as a stronger version of itself
router.post('/', async (req: Request, res: Response) => {
  const { question, answer } = req.body as { question?: unknown; answer?: unknown };

  if (typeof question !== 'string' || question.trim().length === 0) {
    res.status(400).json({ error: 'Question is required.' });
    return;
  }
  if (typeof answer !== 'string' || answer.trim().length < MIN_ANSWER_CHARS) {
    res.status(400).json({ error: `Answer must be at least ${MIN_ANSWER_CHARS} characters.` });
    return;
  }
  if (question.length > MAX_QUESTION_CHARS || answer.length > MAX_ANSWER_CHARS) {
    res.status(400).json({ error: 'Question or answer is too long.' });
    return;
  }

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    res.status(503).json({ error: 'Stronger answers need the AI, which is not configured on this server.' });
    return;
  }
  if (!consumeAICall('text')) {
    res.status(429).json({ error: "Today's AI limit has been reached. Try again tomorrow." });
    return;
  }

  try {
    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL?.trim() || DEFAULT_OPENAI_MODEL,
        temperature: 0.4,
        reasoning_effort: DEFAULT_REASONING_EFFORT,
        messages: [
          {
            role: 'system',
            content:
              'You are an interview coach. Rewrite the candidate answer into a stronger spoken answer to the same question. ' +
              'Keep the candidate\'s own story, facts and first-person voice. Use a clear order (situation, what they did, result). ' +
              'Never invent facts: no new employers, names, numbers, outcomes or results the candidate did not state. ' +
              'Where a detail or result is missing, write a placeholder in square brackets for them to fill, such as [number of customers] or [result, e.g. no repeat errors in 3 months]. ' +
              'First set hasConcreteExample: true only if the candidate describes a specific real event they were part of. ' +
              'If it is false, you must NOT write a story: write a fill-in-the-blanks answer in their voice where every situation, action and result is a bracketed placeholder, ' +
              'for example: "At [company], we had to [decision] before [missing information] was available. I [first step], then [second step]. As a result, [outcome]. I learned [lesson]." ' +
              'Keep it under 150 words and natural to say out loud. Then list 2-3 short notes on what you changed and why.'
          },
          { role: 'user', content: `Question: ${question.trim()}\n\nCandidate answer: ${answer.trim()}` }
        ],
        response_format: {
          type: 'json_schema',
          json_schema: { name: 'improved_answer', strict: true, schema: improveJsonSchema }
        }
      })
    });

    if (!response.ok) {
      throw new Error(`OpenAI request failed (${response.status}).`);
    }

    const completion = (await response.json()) as ChatCompletion;
    const parsed = JSON.parse(completion.choices?.[0]?.message?.content ?? '{}') as {
      improvedAnswer?: unknown;
      changes?: unknown;
    };

    if (typeof parsed.improvedAnswer !== 'string' || !isStringArray(parsed.changes)) {
      throw new Error('Unexpected AI response shape.');
    }

    res.json({ improvedAnswer: parsed.improvedAnswer.trim(), changes: parsed.changes });
  } catch (error) {
    console.error('Error improving answer:', error);
    res.status(502).json({ error: 'Could not write a stronger answer right now. Please try again.' });
  }
});

export default router;
