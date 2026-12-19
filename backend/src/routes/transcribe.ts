import express, { Request, Response, Router } from 'express';
import { consumeAICall } from '../utils/aiBudget';

const router = Router();
const OPENAI_TRANSCRIBE_URL = 'https://api.openai.com/v1/audio/transcriptions';
const DEFAULT_TRANSCRIBE_MODEL = 'gpt-transcribe';
/** Roughly 4-5 minutes of compressed speech; answers are capped well below that. */
export const MAX_AUDIO_BYTES = 6 * 1024 * 1024;

const extensionFor: Record<string, string> = {
  'audio/webm': 'webm',
  'video/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav'
};

// POST /api/transcribe - turn a recorded answer into text, for browsers without speech recognition
router.post(
  '/',
  express.raw({ type: Object.keys(extensionFor), limit: MAX_AUDIO_BYTES }),
  async (req: Request, res: Response) => {
    const mimeType = (req.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();
    const extension = extensionFor[mimeType];

    if (!extension || !Buffer.isBuffer(req.body) || req.body.length === 0) {
      res.status(400).json({ error: 'Send the recording as audio (webm, ogg, mp4, mp3 or wav).' });
      return;
    }

    const apiKey = process.env.OPENAI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({ error: 'Voice transcription is not configured on this server.' });
      return;
    }
    if (!consumeAICall('transcribe')) {
      res.status(429).json({ error: "Voice transcription has reached today's limit. Type your answer instead." });
      return;
    }

    try {
      const form = new FormData();
      form.append('file', new Blob([new Uint8Array(req.body)], { type: mimeType }), `answer.${extension}`);
      form.append('model', process.env.OPENAI_TRANSCRIBE_MODEL?.trim() || DEFAULT_TRANSCRIBE_MODEL);
      // gpt-transcribe uses languages[] instead of the legacy language field.
      form.append('languages[]', 'en');
      form.append('response_format', 'json');

      const response = await fetch(OPENAI_TRANSCRIBE_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}` },
        body: form
      });

      if (!response.ok) {
        throw new Error(`OpenAI transcription failed (${response.status}).`);
      }

      const result = (await response.json()) as { text?: unknown };
      res.json({ text: typeof result.text === 'string' ? result.text.trim() : '' });
    } catch (error) {
      console.error('Error transcribing audio:', error);
      res.status(502).json({ error: 'Could not transcribe the recording. Please try again or type your answer.' });
    }
  }
);

export default router;
