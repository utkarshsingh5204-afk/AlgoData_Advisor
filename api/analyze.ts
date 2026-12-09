import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  analyzeDatasetWithGemini,
  mapAnalyzeErrorToHttp,
  type AnalyzeRequestBody,
} from '../lib/geminiAnalyzer.ts';

type VercelRequest = IncomingMessage & {
  body?: unknown;
};

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: VercelRequest): Promise<unknown> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      return JSON.parse(req.body);
    }
    return req.body;
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return undefined;
  return JSON.parse(raw);
}

export default async function handler(req: VercelRequest, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: `Method ${req.method ?? 'UNKNOWN'} not allowed. Use POST.` });
    return;
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      sendJson(res, 500, {
        error:
          'GEMINI_API_KEY is not configured. Add GEMINI_API_KEY in your Vercel Project Environment Variables (or Settings > Secrets) and redeploy.',
      });
      return;
    }

    const body = (await readJsonBody(req)) as AnalyzeRequestBody | undefined;
    if (
      !body ||
      !body.profile ||
      !Array.isArray(body.profile.columns) ||
      body.profile.columns.length === 0
    ) {
      sendJson(res, 400, {
        error: 'Invalid dataset profile. Please upload a valid non-empty CSV or Excel dataset.',
      });
      return;
    }

    const result = await analyzeDatasetWithGemini(body, apiKey);
    sendJson(res, 200, result);
  } catch (error) {
    console.error('Error in Vercel /api/analyze:', error);
    const mapped = mapAnalyzeErrorToHttp(error);
    sendJson(res, mapped.status, { error: mapped.error });
  }
}
