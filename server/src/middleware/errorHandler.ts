import { ErrorRequestHandler } from 'express';
import multer from 'multer';
import { Prisma } from '@prisma/client';
import { AppError } from '../utils/AppError';
import { isProd } from '../config/env';

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {

  // ── Operational (expected) errors ──────────────────────────────────────────
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: { code: err.code, message: err.message, details: err.details },
    });
  }

  // ── Multer upload errors ───────────────────────────────────────────────────
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'   ? 'Image must be smaller than 5 MB' :
      err.code === 'LIMIT_UNEXPECTED_FILE' ? `Unexpected field "${err.field}"` :
      err.message;
    return res.status(400).json({
      success: false,
      error: { code: 'UPLOAD_ERROR', message },
    });
  }

  // ── Prisma errors → friendly HTTP codes ───────────────────────────────────
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      return res.status(409).json({
        success: false,
        error: {
          code: 'CONFLICT',
          message: 'A record with these unique values already exists',
          details: err.meta,
        },
      });
    }
    if (err.code === 'P2025') {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Record not found' },
      });
    }
    if (err.code === 'P2003') {
      return res.status(409).json({
        success: false,
        error: { code: 'FK_CONSTRAINT', message: 'Operation violates a relation constraint' },
      });
    }
    if (err.code === 'P2014') {
      return res.status(409).json({
        success: false,
        error: { code: 'RELATION_VIOLATION', message: 'The change would violate a required relation' },
      });
    }
  }

  // ── Validation / JWT errors with recognisable names ───────────────────────
  if ((err as Error)?.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      error: { code: 'INVALID_TOKEN', message: 'Invalid token' },
    });
  }
  if ((err as Error)?.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      error: { code: 'TOKEN_EXPIRED', message: 'Token has expired' },
    });
  }

  // ── Unknown / programmer errors ────────────────────────────────────────────
  console.error('[unhandled error]', err);
  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: isProd ? 'Internal server error' : (err as Error)?.message ?? 'Unknown error',
    },
  });
};
