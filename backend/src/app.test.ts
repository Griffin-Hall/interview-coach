import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { createApp } from './app';
import { resetAIBudget } from './utils/aiBudget';
import { getNextQuestion, SESSION_LENGTH } from './data/questions';
import { heuristicScores, overallScore } from './services/scoring';

const realFetch = globalThis.fetch;
let server: Server;
let base = '';
let openAICalls = 0;

/** Fake OpenAI: counts calls and returns a fixed scored analysis. */
function fakeOpenAI(scores: Record<string, number>) {
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    if (url.startsWith('https://api.openai.com')) {
      openAICalls++;
      const content = JSON.stringify({
        scores,
        strengths: ['Clear opening.', 'Named the customer impact.'],
        gaps: ['No metric.', 'Skipped the result.'],
        followUp: 'What changed afterwards?'
      });
      return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });
    }
    return realFetch(input, init);
  }) as typeof fetch;
}

const STRONG_ANSWER =
  'In my previous role, the situation was that a key customer received the wrong order three times. ' +
  'My task was to fix it and keep them. First I apologised and called them directly, then I reviewed the ' +
  'warehouse logs and found a mislabelled SKU. After that I worked with the warehouse team to relabel stock. ' +
  'As a result, wrong-order tickets dropped by 40% in two weeks and the customer renewed. I learned to check the process, not just the case.';
const WEAK_ANSWER = 'I would just try my best to help them out and be nice about it.';
const QUESTION =
  'A customer is frustrated because they received the wrong order for the third time. How would you handle this situation?';

/** Loose shape of analysis responses in these tests. */
type AnalysisBody = {
  scores: Record<string, number>;
  overall: number;
  meta: { source: string; message?: string };
};

const post = (path: string, body: unknown) =>
  realFetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

before(async () => {
  process.env.NODE_ENV = 'test';
  server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => {
  globalThis.fetch = realFetch;
  server.close();
});

beforeEach(() => {
  resetAIBudget();
  openAICalls = 0;
  globalThis.fetch = realFetch;
  delete process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_MODEL;
  delete process.env.OPENAI_TRANSCRIBE_MODEL;
  delete process.env.AI_DAILY_LIMIT;
  delete process.env.TTS_DAILY_LIMIT;
  delete process.env.TRANSCRIBE_DAILY_LIMIT;
});

describe('removed endpoints', () => {
  test('the shared sessions API and debug prompt preview are gone', async () => {
    assert.equal((await realFetch(`${base}/api/sessions`)).status, 404);
    assert.equal((await realFetch(`${base}/api/analyze-answer/preview-prompt?question=a&answer=b&interviewType=cs_ops`)).status, 404);
  });
});

describe('input limits', () => {
  test('rejects answers over 4000 characters before calling the AI', async () => {
    process.env.OPENAI_API_KEY = 'test-key';
    fakeOpenAI({ structure: 3, specificity: 3, impact: 3, relevance: 3 });
    const res = await post('/api/analyze-answer', { question: QUESTION, answer: 'x'.repeat(4001), interviewType: 'cs_ops' });
    assert.equal(res.status, 400);
    assert.equal(openAICalls, 0);
  });

  test('rejects custom-role input over 8000 characters', async () => {
    const res = await post('/api/questions/custom', { mode: 'job_description', input: 'y'.repeat(8001) });
    assert.equal(res.status, 400);
  });
});

describe('daily AI cap', () => {
  test('when the cap is used up, analysis falls back to built-in coaching without calling OpenAI', async () => {
    process.env.OPENAI_API_KEY = 'test-key';
    process.env.AI_DAILY_LIMIT = '1';
    fakeOpenAI({ structure: 4, specificity: 4, impact: 4, relevance: 4 });

    const first = (await (await post('/api/analyze-answer', { question: QUESTION, answer: STRONG_ANSWER, interviewType: 'cs_ops' })).json()) as AnalysisBody;
    assert.equal(first.meta.source, 'llm');

    const second = (await (await post('/api/analyze-answer', { question: QUESTION, answer: STRONG_ANSWER, interviewType: 'cs_ops' })).json()) as AnalysisBody;
    assert.equal(second.meta.source, 'fallback');
    assert.match(second.meta.message ?? '', /limit/i);
    assert.equal(openAICalls, 1);
    assert.equal(typeof second.overall, 'number');
  });

  test('read aloud returns 429 once its cap is used up', async () => {
    process.env.OPENAI_API_KEY = 'test-key';
    process.env.TTS_DAILY_LIMIT = '0';
    const res = await post('/api/speech', { text: 'Hello there, candidate.' });
    assert.equal(res.status, 429);
  });
});

describe('scoring', () => {
  test('AI scores are clamped to 1-5 and the overall is computed by the server', async () => {
    process.env.OPENAI_API_KEY = 'test-key';
    fakeOpenAI({ structure: 9, specificity: 4, impact: 0, relevance: 3 });
    const body = (await (await post('/api/analyze-answer', { question: QUESTION, answer: STRONG_ANSWER, interviewType: 'cs_ops' })).json()) as AnalysisBody;
    assert.deepEqual(body.scores, { structure: 5, specificity: 4, impact: 1, relevance: 3 });
    assert.equal(body.overall, 65);
  });

  test('without AI, a specific STAR answer with a metric scores well above a vague one', () => {
    const strong = overallScore(heuristicScores(QUESTION, STRONG_ANSWER, 'behavioral'));
    const weak = overallScore(heuristicScores(QUESTION, WEAK_ANSWER, 'behavioral'));
    assert.ok(strong >= 75, `strong answer scored ${strong}`);
    assert.ok(weak <= 40, `weak answer scored ${weak}`);
  });

  test('overall spans 20 (all 1s) to 100 (all 5s)', () => {
    assert.equal(overallScore({ structure: 1, specificity: 1, impact: 1, relevance: 1 }), 20);
    assert.equal(overallScore({ structure: 5, specificity: 5, impact: 5, relevance: 5 }), 100);
  });
});

describe('question sessions', () => {
  const walk = (seed: number) => {
    const ids: string[] = [];
    let last: string | undefined;
    for (;;) {
      const r = getNextQuestion('behavioral', last, seed);
      if (!r.question) break;
      ids.push(r.question.id);
      last = r.question.id;
    }
    return ids;
  };

  test('a seeded session has 10 unique questions in a stable order', () => {
    const a = walk(12345);
    assert.equal(a.length, SESSION_LENGTH);
    assert.equal(new Set(a).size, SESSION_LENGTH);
    assert.deepEqual(walk(12345), a);
  });

  test('different seeds give different sessions', () => {
    assert.notDeepEqual(walk(1), walk(987654));
  });
});

describe('OpenAI request compatibility', () => {
  test('chat calls use gpt-6-luna, reasoning_effort none, and strict json_schema', async () => {
    process.env.OPENAI_API_KEY = 'test-key';
    const bodies: Array<Record<string, unknown>> = [];
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      if (String(input).startsWith('https://api.openai.com')) {
        openAICalls++;
        bodies.push(JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>);
        const url = String(input);
        if (url.includes('/chat/completions')) {
          const last = bodies[bodies.length - 1];
          const schemaName = (last.response_format as { json_schema?: { name?: string } } | undefined)?.json_schema
            ?.name;
          const content =
            schemaName === 'custom_interview_questions'
              ? JSON.stringify({
                  roleLabel: 'Support Lead',
                  questions: [
                    { text: 'Walk me through a difficult customer escalation you owned.', tags: ['ownership'] },
                    { text: 'How do you decide which tickets to handle first?', tags: ['prioritization'] },
                    { text: 'Tell me about a process you improved for the support team.', tags: ['process'] },
                    { text: 'Describe a time you coached someone through a hard case.', tags: ['coaching'] },
                    { text: 'How would you explain a technical issue to a customer?', tags: ['communication'] }
                  ]
                })
              : schemaName === 'improved_answer'
                ? JSON.stringify({ improvedAnswer: 'A stronger answer.', changes: ['Added a result.', 'Clearer order.'] })
                : JSON.stringify({
                    scores: { structure: 4, specificity: 4, impact: 4, relevance: 4 },
                    strengths: ['Clear opening.', 'Named the customer impact.'],
                    gaps: ['No metric.', 'Skipped the result.'],
                    followUp: 'What changed afterwards?'
                  });
          return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });
        }
      }
      return realFetch(input, init);
    }) as typeof fetch;

    const analysis = (await (
      await post('/api/analyze-answer', { question: QUESTION, answer: STRONG_ANSWER, interviewType: 'cs_ops' })
    ).json()) as AnalysisBody;
    assert.equal(analysis.meta.source, 'llm');
    const custom = (await (
      await post('/api/questions/custom', {
        mode: 'job_description',
        input: 'Support lead who owns escalations, coaching, and queue health for a SaaS product.',
        questionCount: 5
      })
    ).json()) as { meta?: { source?: string } };
    assert.equal(custom.meta?.source, 'llm');
    assert.equal((await post('/api/improve-answer', { question: QUESTION, answer: WEAK_ANSWER })).status, 200);

    assert.equal(bodies.length, 3);
    for (const body of bodies) {
      assert.equal(body.model, 'gpt-6-luna');
      assert.equal(body.reasoning_effort, 'none');
      assert.equal(typeof body.temperature, 'number');
      const format = body.response_format as { type?: string; json_schema?: { strict?: boolean } };
      assert.equal(format.type, 'json_schema');
      assert.equal(format.json_schema?.strict, true);
    }
  });
});

describe('rate limits', () => {
  test('a single visitor is slowed down after 30 analyses in 10 minutes', async () => {
    let last = 0;
    for (let i = 0; i < 31; i++) {
      last = (await post('/api/analyze-answer', { question: QUESTION, answer: STRONG_ANSWER, interviewType: 'cs_ops' })).status;
    }
    assert.equal(last, 429);
  });
});

/** Fake OpenAI that answers with a fixed JSON body, for non-analysis endpoints. */
function fakeOpenAIRaw(body: unknown) {
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    if (String(input).startsWith('https://api.openai.com')) {
      openAICalls++;
      return new Response(JSON.stringify(body), { status: 200 });
    }
    return realFetch(input, init);
  }) as typeof fetch;
}

describe('stronger answer', () => {
  test('returns the rewritten answer and what changed', async () => {
    process.env.OPENAI_API_KEY = 'test-key';
    const content = JSON.stringify({ improvedAnswer: 'A stronger answer.', changes: ['Added a result.', 'Clearer order.'] });
    fakeOpenAIRaw({ choices: [{ message: { content } }] });
    const res = await post('/api/improve-answer', { question: QUESTION, answer: WEAK_ANSWER });
    assert.equal(res.status, 200);
    const body = (await res.json()) as { improvedAnswer: string; changes: string[] };
    assert.equal(body.improvedAnswer, 'A stronger answer.');
    assert.equal(body.changes.length, 2);
  });

  test('says so plainly when the AI is not configured or the daily cap is used up', async () => {
    assert.equal((await post('/api/improve-answer', { question: QUESTION, answer: WEAK_ANSWER })).status, 503);
    process.env.OPENAI_API_KEY = 'test-key';
    process.env.AI_DAILY_LIMIT = '0';
    fakeOpenAIRaw({});
    assert.equal((await post('/api/improve-answer', { question: QUESTION, answer: WEAK_ANSWER })).status, 429);
    assert.equal(openAICalls, 0);
  });
});

describe('transcription', () => {
  const sendAudio = (bytes: Uint8Array, type = 'audio/webm') =>
    realFetch(`${base}/api/transcribe`, { method: 'POST', headers: { 'Content-Type': type }, body: bytes });

  test('turns a recording into text', async () => {
    process.env.OPENAI_API_KEY = 'test-key';
    fakeOpenAIRaw({ text: ' I fixed the import template. ' });
    const res = await sendAudio(new Uint8Array([1, 2, 3, 4]));
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { text: 'I fixed the import template.' });
  });

  test('sends gpt-transcribe with languages rather than the retired language field', async () => {
    process.env.OPENAI_API_KEY = 'test-key';
    let form: FormData | undefined;
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      if (String(input).startsWith('https://api.openai.com')) {
        openAICalls++;
        form = init?.body as FormData;
        return new Response(JSON.stringify({ text: 'Hello there.' }), { status: 200 });
      }
      return realFetch(input, init);
    }) as typeof fetch;

    const res = await sendAudio(new Uint8Array([1, 2, 3, 4]));
    assert.equal(res.status, 200);
    assert.equal(form?.get('model'), 'gpt-transcribe');
    assert.equal(form?.get('languages[]'), 'en');
    assert.equal(form?.get('language'), null);
    assert.equal(form?.get('response_format'), 'json');
  });

  test('rejects non-audio and oversized uploads before calling OpenAI', async () => {
    process.env.OPENAI_API_KEY = 'test-key';
    fakeOpenAIRaw({ text: 'x' });
    assert.equal((await sendAudio(new Uint8Array([1]), 'application/json')).status, 400);
    assert.equal((await sendAudio(new Uint8Array(7 * 1024 * 1024))).status, 413);
    assert.equal(openAICalls, 0);
  });

  test('returns 429 once the daily transcription cap is used up', async () => {
    process.env.OPENAI_API_KEY = 'test-key';
    process.env.TRANSCRIBE_DAILY_LIMIT = '0';
    assert.equal((await sendAudio(new Uint8Array([1, 2]))).status, 429);
  });
});
