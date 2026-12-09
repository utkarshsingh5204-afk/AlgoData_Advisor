import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  analyzeDatasetWithGemini,
  mapAnalyzeErrorToHttp,
  type AnalyzeRequestBody,
} from '../lib/geminiAnalyzer';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({
      error: `Method ${req.method ?? 'UNKNOWN'} not allowed. Use POST.`,
    });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return res.status(500).json({
        error:
          'GEMINI_API_KEY is not configured. Add GEMINI_API_KEY in Vercel Project Settings > Environment Variables and redeploy.',
      });
    }

    let body: AnalyzeRequestBody | undefined;
    if (typeof req.body === 'string') {
      body = JSON.parse(req.body) as AnalyzeRequestBody;
    } else if (req.body && typeof req.body === 'object') {
      body = req.body as AnalyzeRequestBody;
    }

    if (
      !body ||
      !body.profile ||
      !Array.isArray(body.profile.columns) ||
      body.profile.columns.length === 0
    ) {
      return res.status(400).json({
        error: 'Invalid dataset profile. Please upload a valid non-empty CSV or Excel dataset.',
      });
    }

    const result = await analyzeDatasetWithGemini(body, apiKey);
    return res.status(200).json(result);
  } catch (error) {
    console.error('Error in Vercel /api/analyze:', error);
    const mapped = mapAnalyzeErrorToHttp(error);
    return res.status(mapped.status).json({ error: mapped.error });
  }
}
