// Vercel entry point: the same handler, wrapped as a serverless function.

import { handleApi } from '../lib/app.js';

export default function handler(req, res) {
  return handleApi(req, res);
}
