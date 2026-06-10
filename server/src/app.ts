import path from 'path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { env, isProd } from './config/env';
import apiRoutes from './routes';
import { notFound } from './middleware/notFound';
import { errorHandler } from './middleware/errorHandler';

export function createApp() {
  const app = express();

  // ── Security headers ────────────────────────────────────────────────────────
  app.use(
    helmet({
      // Allow images from the uploads directory to load in the browser
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // ── CORS ────────────────────────────────────────────────────────────────────
  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));

  // ── Body parsers ────────────────────────────────────────────────────────────
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // ── Logging ─────────────────────────────────────────────────────────────────
  app.use(morgan(isProd ? 'combined' : 'dev'));

  // ── Static file serving — member photos ─────────────────────────────────────
  // Serves everything under  uploads/  as  /uploads/<filename>
  // e.g. DB stores "/uploads/photos/photo-abc-123.jpg"
  //      browser fetches "https://api.example.com/uploads/photos/photo-abc-123.jpg"
  app.use(
    '/uploads',
    express.static(path.resolve(process.cwd(), 'uploads'), {
      maxAge: isProd ? '7d' : 0,      // cache in prod, never in dev
      etag: true,
      lastModified: true,
      dotfiles: 'deny',              // never expose hidden files
    }),
  );

  // ── Rate limiters ───────────────────────────────────────────────────────────
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: { code: 'RATE_LIMITED', message: 'Too many attempts, try again later' },
    },
  });
  app.use('/api/v1/auth/login', authLimiter);

  // ── API routes ──────────────────────────────────────────────────────────────
  app.use('/api/v1', apiRoutes);

  // ── 404 + global error handler ──────────────────────────────────────────────
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
