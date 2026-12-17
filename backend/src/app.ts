import express, { Request, Response } from 'express';
import cors, { CorsOptions } from 'cors';

import questionsRouter from './routes/questions';
import analysisRouter from './routes/analysis';
import speechRouter from './routes/speech';
import improveRouter from './routes/improve';
import transcribeRouter from './routes/transcribe';
import {
  analysisLimiter,
  customQuestionsLimiter,
  generalLimiter,
  improveLimiter,
  speechLimiter,
  transcribeLimiter
} from './middleware/rateLimits';

/** Builds the Express app. Kept separate from listen() so tests can import it. */
export function createApp() {
  const PRODUCTION_FRONTEND_ORIGIN = 'https://griffin-hall.github.io';
  const isProduction = process.env.NODE_ENV === 'production';
  const configuredCorsOrigin = process.env.CORS_ALLOWED_ORIGIN?.trim();

  if (isProduction) {
    if (!configuredCorsOrigin) {
      throw new Error('CORS_ALLOWED_ORIGIN is required in production.');
    }

    if (configuredCorsOrigin !== PRODUCTION_FRONTEND_ORIGIN) {
      throw new Error(
        `CORS_ALLOWED_ORIGIN must be "${PRODUCTION_FRONTEND_ORIGIN}" in production.`
      );
    }
  }

  const allowedOrigins = isProduction
    ? [configuredCorsOrigin as string]
    : [
        PRODUCTION_FRONTEND_ORIGIN,
        'http://localhost:5173',
        'http://127.0.0.1:5173'
      ];

  const corsOptions: CorsOptions = {
    origin: (origin, callback) => {
      // Allow non-browser requests (curl, health checks) with no Origin header.
      if (!origin) {
        callback(null, true);
        return;
      }

      if (allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      const corsError = new Error(`CORS blocked for origin: ${origin}`) as Error & {
        status?: number;
      };
      corsError.status = 403;
      callback(corsError);
    }
  };

  const app = express();

  // Render sits behind one proxy; needed so rate limits see the real client IP.
  app.set('trust proxy', 1);

  // Enable CORS
  app.use(cors(corsOptions));

  // Parse JSON bodies
  app.use(express.json({ limit: '64kb' }));

  // Health check endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      version: '1.0.0'
    });
  });

  // API Routes
  app.use('/api', generalLimiter);
  app.post('/api/questions/custom', customQuestionsLimiter);
  app.use('/api/questions', questionsRouter);
  app.use('/api/analyze-answer', analysisLimiter, analysisRouter);
  app.post('/api/speech', speechLimiter);
  app.use('/api/speech', speechRouter);
  app.use('/api/improve-answer', improveLimiter, improveRouter);
  app.use('/api/transcribe', transcribeLimiter, transcribeRouter);

  // 404 handler
  app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: 'Endpoint not found' });
  });

  // Error handler
  app.use((err: Error, _req: Request, res: Response, _next: express.NextFunction) => {
    const status = (err as Error & { status?: number }).status || 500;
    console.error('Server error:', err);
    res.status(status).json({
      error: status === 500 ? 'Internal server error' : err.message
    });
  });

  return app;
}
