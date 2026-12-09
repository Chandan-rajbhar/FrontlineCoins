import {
  createCloudflareCoinMiddleware,
  generateCoinWithCloudflare,
} from '../server/cloudflareCoinService.mjs';

const nodeMiddleware = createCloudflareCoinMiddleware(process.env);

export default async function handler(req, res) {
  // Vercel parses req.body automatically on Node serverless functions; if already parsed, invoke directly
  if (req.method === 'POST' && req.body !== undefined) {
    const allowedOrigin = String(process.env.ALLOWED_ORIGIN || '*').trim() || '*';
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Cache-Control', 'no-store');

    try {
      const specs =
        typeof req.body === 'string'
          ? JSON.parse(req.body || '{}')
          : req.body && typeof req.body === 'object'
          ? req.body
          : {};
      const result = await generateCoinWithCloudflare(specs, process.env);
      res.status(200).json(result);
    } catch (err) {
      const statusCode =
        err && typeof err === 'object' && 'statusCode' in err && typeof err.statusCode === 'number'
          ? err.statusCode
          : 500;
      const message =
        err instanceof Error ? err.message : 'Failed to generate coin image with Cloudflare AI.';
      const prompt =
        err &&
        typeof err === 'object' &&
        'generatedPrompt' in err &&
        typeof err.generatedPrompt === 'string'
          ? err.generatedPrompt
          : undefined;
      res.status(statusCode).json({ error: message, prompt });
    }
    return;
  }

  return nodeMiddleware(req, res, () => {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Not found.' }));
  });
}
