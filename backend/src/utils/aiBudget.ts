/**
 * Daily caps on calls that spend the server's OpenAI key. In memory, so they
 * reset on restart; that's fine for a single small instance. Counters roll over
 * at midnight UTC.
 */
type Bucket = 'text' | 'speech' | 'transcribe';

const DEFAULT_LIMITS: Record<Bucket, number> = { text: 300, speech: 100, transcribe: 100 };
const ENV_KEYS: Record<Bucket, string> = {
  text: 'AI_DAILY_LIMIT',
  speech: 'TTS_DAILY_LIMIT',
  transcribe: 'TRANSCRIBE_DAILY_LIMIT'
};

let day = '';
const used: Record<Bucket, number> = { text: 0, speech: 0, transcribe: 0 };

function limitFor(bucket: Bucket): number {
  const raw = Number(process.env[ENV_KEYS[bucket]]);
  return Number.isFinite(raw) && raw >= 0 ? raw : DEFAULT_LIMITS[bucket];
}

/** Takes one call from today's allowance. Returns false when the cap is reached. */
export function consumeAICall(bucket: Bucket): boolean {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) {
    day = today;
    used.text = 0;
    used.speech = 0;
    used.transcribe = 0;
  }
  if (used[bucket] >= limitFor(bucket)) return false;
  used[bucket] += 1;
  return true;
}

/** For tests. */
export function resetAIBudget(): void {
  day = '';
  used.text = 0;
  used.speech = 0;
  used.transcribe = 0;
}
