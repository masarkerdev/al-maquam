/**
 * Upload utility
 * ─────────────────────────────────────────────────────────────────────────────
 * Multer middleware for receiving multipart/form-data files.
 * Sharp for resizing/compressing photos before they're persisted.
 *
 * Storage strategy
 *   • Default  : local disk at  uploads/photos/
 *   • Production: swap diskStorage for multer-s3 or similar; only
 *     processImage() and the DB URL value need to change.
 */

import path from 'path';
import fs from 'fs';
import multer, { FileFilterCallback } from 'multer';
import sharp from 'sharp';
import { Request } from 'express';
import { AppError } from './AppError';

// ── Constants ─────────────────────────────────────────────────────────────────

export const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');
export const PHOTOS_DIR = path.join(UPLOAD_DIR, 'photos');
export const TEMP_DIR   = path.join(UPLOAD_DIR, 'temp');

const ALLOWED_MIME = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const OUTPUT_SIZE   = 400;              // square output px
const OUTPUT_QUALITY = 82;             // JPEG quality

// Ensure directories exist at startup
// Vercel serverless এ filesystem নেই — try/catch দিয়ে ignore করো
try {
  [PHOTOS_DIR, TEMP_DIR].forEach((dir) => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  });
} catch {
  // Vercel/serverless environment — no persistent filesystem, skip
}

// ── Multer config ─────────────────────────────────────────────────────────────

/** Save incoming files to temp/ until processed. */
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, TEMP_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, `tmp-${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});

const fileFilter = (_req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
  if (ALLOWED_MIME.has(file.mimetype)) {
    cb(null, true);
  } else {
    // multer v2 FileFilterCallback: cb(Error) to reject, cb(null, true) to accept
    cb(
      new AppError(
        400,
        `Unsupported file type "${file.mimetype}". Accepted: JPEG, PNG, WebP`,
        'INVALID_FILE_TYPE',
      ),
    );
  }
};

export const uploadMiddleware = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
});

// ── Image processing ──────────────────────────────────────────────────────────

export interface ProcessedImage {
  filename: string;   // e.g. photo-abc-123.jpg
  filePath: string;   // absolute path on disk
  publicPath: string; // URL path, e.g. /uploads/photos/photo-abc-123.jpg
  sizeBytes: number;
  width: number;
  height: number;
}

/**
 * Reads the temp file produced by multer, resizes it to a square thumbnail
 * with sharp, writes the result to uploads/photos/, and deletes the temp file.
 */
export async function processImage(
  tempPath: string,
  memberId: string,
): Promise<ProcessedImage> {
  const filename = `photo-${memberId}-${Date.now()}.jpg`;
  const filePath = path.join(PHOTOS_DIR, filename);

  try {
    const info = await sharp(tempPath)
      .resize(OUTPUT_SIZE, OUTPUT_SIZE, {
        fit: 'cover',         // crop to fill the square
        position: 'centre',
        withoutEnlargement: false,
      })
      .jpeg({ quality: OUTPUT_QUALITY, mozjpeg: true })
      .toFile(filePath);

    return {
      filename,
      filePath,
      publicPath: `/uploads/photos/${filename}`,
      sizeBytes: info.size,
      width: info.width,
      height: info.height,
    };
  } finally {
    // Always clean up the temp file even if sharp fails
    safeUnlink(tempPath);
  }
}

// ── File helpers ──────────────────────────────────────────────────────────────

/** Delete a file without throwing if it doesn't exist. */
export function safeUnlink(filePath: string): void {
  try {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch {
    // Non-fatal — log but don't propagate
    console.warn('[upload] could not delete file:', filePath);
  }
}

/**
 * Convert a public URL path (e.g. /uploads/photos/photo-x.jpg)
 * stored in the DB to an absolute filesystem path.
 */
export function publicPathToAbsolute(publicPath: string): string {
  // Strip leading slash and resolve from project root
  return path.resolve(process.cwd(), publicPath.replace(/^\//, ''));
}

/**
 * Wrap multer's single-file middleware in a promise so async controllers
 * can await it cleanly and errors flow to the errorHandler.
 *
 * Usage:
 *   router.post('/:id/photo', authGuard, uploadSingle('photo'), controller.uploadPhoto);
 */
export function uploadSingle(field: string) {
  const middleware = uploadMiddleware.single(field);
  return (
    req: import('express').Request,
    res: import('express').Response,
    next: import('express').NextFunction,
  ): void => {
    middleware(req, res, (err) => {
      if (!err) return next();
      // Re-wrap multer errors as AppErrors so errorHandler formats them
      if (err instanceof multer.MulterError) {
        return next(
          new AppError(
            400,
            err.code === 'LIMIT_FILE_SIZE'
              ? 'Image must be smaller than 5 MB'
              : err.message,
            'UPLOAD_ERROR',
          ),
        );
      }
      next(err); // AppError from fileFilter or other error
    });
  };
}
