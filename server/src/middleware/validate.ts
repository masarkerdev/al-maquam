import { RequestHandler } from 'express';
import { AnyZodObject, ZodError } from 'zod';
import { AppError } from '../utils/AppError';

/**
 * Validates req.body / req.query / req.params against a Zod object schema
 * shaped as z.object({ body?, query?, params? }).
 * On success, parsed (and coerced) values are written back onto the request.
 */
export const validate =
  (schema: AnyZodObject): RequestHandler =>
  (req, _res, next) => {
    try {
      const parsed = schema.parse({
        body: req.body,
        query: req.query,
        params: req.params,
      }) as { body?: unknown; query?: unknown; params?: unknown };

      if (parsed.body !== undefined) req.body = parsed.body;
      // Express 4 query/params are writable; cast avoids ParsedQs/ParamsDictionary friction
      if (parsed.query !== undefined) (req as { query: unknown }).query = parsed.query;
      if (parsed.params !== undefined) (req as { params: unknown }).params = parsed.params;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        return next(AppError.badRequest('Validation failed', err.flatten()));
      }
      next(err);
    }
  };
