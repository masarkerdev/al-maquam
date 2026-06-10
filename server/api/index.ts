/**
 * Vercel serverless entry point.
 *
 * Vercel এ Express app চালাতে হলে app.listen() করা যাবে না।
 * শুধু Express app টা export করতে হবে — Vercel নিজে handle করে।
 */
import { createApp } from '../src/app';

const app = createApp();

export default app;
