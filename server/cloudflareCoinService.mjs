const DEFAULT_CLOUDFLARE_MODEL = '@cf/black-forest-labs/flux-1-schnell';
const ALLOWED_STATIC_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);

function readAscii(bytes, start, end) {
  let out = '';
  for (let i = start; i < end && i < bytes.length; i += 1) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

function base64ToUint8Array(base64) {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(base64, 'base64'));
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function uint8ArrayToBase64(bytes) {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function detectStaticRasterMime(bytes) {
  if (!bytes || bytes.length < 12) return null;
  // PNG: 89 50 4E 47
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return 'image/png';
  }
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  // WebP: RIFF....WEBP (reject animated WebP VP8X animation bit)
  if (readAscii(bytes, 0, 4) === 'RIFF' && readAscii(bytes, 8, 12) === 'WEBP') {
    if (readAscii(bytes, 12, 16) === 'VP8X' && bytes.length > 20 && (bytes[20] & 0x02) !== 0) {
      return null;
    }
    return 'image/webp';
  }
  return null;
}

export function validateSpecsOnServer(specs) {
  const issues = [];
  const addons = Array.isArray(specs.addons) ? specs.addons : [];
  const sizeNum = parseFloat(String(specs.size || ''));

  if (!specs.productName) {
    issues.push('Product type is required.');
  }
  if (!specs.shape) {
    issues.push('Coin shape is required.');
  }
  if (specs.shape === 'custom' && !String(specs.customShapeDescription || '').trim()) {
    issues.push('Custom Cutout shape requires a shape description.');
  }
  if (!Number.isFinite(sizeNum) || sizeNum < 0.75 || sizeNum > 6) {
    issues.push('Coin size must be between 0.75 in and 6.00 in.');
  }
  if (specs.relief === '3d' && addons.includes('epoxy')) {
    issues.push(
      'Contradictory options: Epoxy protective dome requires 2D Classic flat relief and cannot be combined with 3D Sculpted relief.'
    );
  }
  if (specs.productId === 'bottle-opener' && Number.isFinite(sizeNum) && sizeNum < 1.75) {
    issues.push('Bottle Opener coins require a minimum size of 1.75 in.');
  }
  if (
    specs.artworkStatus === 'upload' &&
    !specs.referenceArtworkDataUrl &&
    !String(specs.coinText || '').trim() &&
    !String(specs.designNotes || '').trim()
  ) {
    issues.push('Upload artwork is selected without an image or design description.');
  }

  return issues;
}

export function buildDeterministicCoinPrompt(specs) {
  const shapeText =
    specs.shape === 'custom' && String(specs.customShapeDescription || '').trim()
      ? `custom die-cut shape (${String(specs.customShapeDescription).trim()})`
      : specs.shapeLabel || specs.shape || 'Round';

  const colorsText =
    Array.isArray(specs.enamelColors) && specs.enamelColors.length > 0
      ? specs.enamelColors.join(', ')
      : 'no colored enamel (all-metal finish)';

  const addonsText =
    Array.isArray(specs.addons) && specs.addons.length > 0
      ? specs.addons.join(', ')
      : 'none';

  const exactText = String(specs.coinText || '').trim();
  const designNotes = String(specs.designNotes || '').trim();

  const textClause = exactText
    ? `Include ONLY this exact user-provided text with exact spelling: "${exactText}". Do NOT add, alter, or invent any other words, slogans, dates, or letters.`
    : 'Include NO text, numbers, dates, or lettering anywhere on the coin. Do NOT invent any wording.';

  const artworkClause = designNotes
    ? `Center/surface design strictly follows the customer request: ${designNotes}.`
    : 'Keep the metal surface clean with only a subtle bevel matching the selected shape and plating — do NOT invent extra logos, flags, eagles, skulls, stars, or unrequested symbols.';

  const tweakClause = String(specs.tweakNote || '').trim()
    ? ` Additional refinement requested: ${String(specs.tweakNote).trim()}.`
    : '';

  const sideClause =
    specs.side === 'back'
      ? `back (reverse) side view of the exact same physical coin (keep the exact same ${shapeText} silhouette, ${specs.size || '1.75'}-inch proportion, ${specs.finishLabel || specs.finish || 'Antique brass'} plating, ${specs.edgeLabel || specs.edgeStyle || 'rope edge'} perimeter, and color palette as the front face, rendered as the complementary reverse side)`
      : 'front (obverse) primary face view';

  return [
    `Still, photorealistic studio product photograph of a single physical, manufacturable custom minted ${specs.productName || 'Challenge Coin'}, ${sideClause}.`,
    `Shape & Dimensions: ${shapeText} silhouette, sized to ${specs.size || '1.75'} inches.`,
    `Metal Plating & Finish: ${specs.finishLabel || specs.finish || 'Antique brass'} with realistic brushed/cast metallic micro-texture, natural specular reflections, and recessed patina.`,
    `Relief & Edge: ${specs.relief === '2d' ? '2D Classic crisp multi-level flat metal' : '3D Sculpted dimensional relief'} with a ${specs.edgeLabel || specs.edgeStyle || 'rope edge'} perimeter.`,
    `Enamel Colors: ${colorsText}. Add-ons: ${addonsText}.`,
    textClause,
    artworkClause + tweakClause,
    `Photography & Geometry Constraints: resting flat on a clean neutral matte studio surface (#F4F3EA), soft diffused overhead studio lighting, natural contact shadow, sharp macro focus. Strictly static single-frame still photograph — NO animation, NO video, NO GIF, NO motion blur, NO spinning coin, NO multiple angles or split frames, NO floating parts, NO hands, and NO physically impossible geometry.`,
  ].join(' ');
}

export async function generateCoinWithCloudflare(specs, env = process.env) {
  const issues = validateSpecsOnServer(specs);
  if (issues.length > 0) {
    const err = new Error(issues.join(' '));
    err.statusCode = 400;
    throw err;
  }

  const prompt = buildDeterministicCoinPrompt(specs);
  const accountId = String(env.CLOUDFLARE_ACCOUNT_ID || '').trim();
  const apiToken = String(
    env.CLOUDFLARE_API_TOKEN || env.CLOUDFLARE_WORKERS_AI_TOKEN || ''
  ).trim();

  if (
    !accountId ||
    accountId === 'your_cloudflare_account_id_here' ||
    !apiToken ||
    apiToken === 'your_cloudflare_workers_ai_token_here'
  ) {
    const error = new Error(
      'CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN is missing on the server. Add both to your live hosting Environment Variables (and redeploy), or add both to your local .env file and restart the dev server.'
    );
    error.statusCode = 503;
    error.generatedPrompt = prompt;
    throw error;
  }

  const model = String(env.CLOUDFLARE_IMAGE_MODEL || DEFAULT_CLOUDFLARE_MODEL).trim();
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(
    accountId
  )}/ai/run/${model}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      prompt,
      steps: 4,
    }),
  });

  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  let bytes = null;

  if (contentType.includes('application/json')) {
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload?.success === false) {
      const cfErrors = Array.isArray(payload?.errors)
        ? payload.errors.map((e) => e?.message).filter(Boolean).join('; ')
        : '';
      const err = new Error(
        cfErrors || payload?.message || `Cloudflare Workers AI returned ${response.status}`
      );
      err.statusCode = response.status >= 400 ? response.status : 502;
      err.generatedPrompt = prompt;
      throw err;
    }

    const base64Image = payload?.result?.image;
    if (typeof base64Image === 'string' && base64Image.trim()) {
      bytes = base64ToUint8Array(base64Image.trim());
    }
  } else {
    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      const err = new Error(errText || `Cloudflare Workers AI returned ${response.status}`);
      err.statusCode = response.status;
      err.generatedPrompt = prompt;
      throw err;
    }
    bytes = new Uint8Array(await response.arrayBuffer());
  }

  const detectedMime = detectStaticRasterMime(bytes);
  if (!detectedMime || !ALLOWED_STATIC_IMAGE_MIMES.has(detectedMime)) {
    const err = new Error(
      'Cloudflare Workers AI returned an unsupported or non-static asset format (only static PNG, JPEG, or WebP images are permitted).'
    );
    err.statusCode = 502;
    err.generatedPrompt = prompt;
    throw err;
  }

  return {
    imageUrl: `data:${detectedMime};base64,${uint8ArrayToBase64(bytes)}`,
    mimeType: detectedMime,
    prompt,
    model,
  };
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 6 * 1024 * 1024) {
        reject(new Error('Request payload too large (max 6MB).'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON request body.'));
      }
    });
    req.on('error', reject);
  });
}

function buildCorsHeaders(env = {}) {
  const allowedOrigin = String(env.ALLOWED_ORIGIN || '*').trim() || '*';
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

/**
 * Runtime-agnostic Web Fetch handler for POST /api/generate-coin
 * Works in Cloudflare Workers/Pages Functions, Netlify Functions v2, Vercel, or Node adapters.
 */
export async function handleCoinGenerationWebRequest(request, env = {}) {
  const corsHeaders = buildCorsHeaders(env);
  const method = String(request.method || 'GET').toUpperCase();

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (method !== 'POST') {
    return new Response(
      JSON.stringify({
        error: `Method ${method} not allowed on /api/generate-coin. Use POST.`,
      }),
      {
        status: 405,
        headers: {
          ...corsHeaders,
          Allow: 'POST, OPTIONS',
          'Content-Type': 'application/json',
        },
      }
    );
  }

  try {
    const specs = await request.json().catch(() => {
      const parseErr = new Error('Invalid JSON request body.');
      parseErr.statusCode = 400;
      throw parseErr;
    });
    const result = await generateCoinWithCloudflare(specs || {}, env);
    return new Response(JSON.stringify(result), {
      status: 200,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    const statusCode =
      err && typeof err === 'object' && 'statusCode' in err && typeof err.statusCode === 'number'
        ? err.statusCode
        : 500;
    const message =
      err instanceof Error ? err.message : 'Failed to generate coin image with Cloudflare AI.';
    const prompt =
      err && typeof err === 'object' && 'generatedPrompt' in err && typeof err.generatedPrompt === 'string'
        ? err.generatedPrompt
        : undefined;
    return new Response(JSON.stringify({ error: message, prompt }), {
      status: statusCode,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    });
  }
}

export function createCloudflareCoinMiddleware(env = process.env) {
  const corsHeaders = buildCorsHeaders(env);

  return async (req, res, next) => {
    const urlPath = (req.url || '').split('?')[0];
    if (urlPath !== '/api/generate-coin') {
      return next();
    }

    for (const [key, value] of Object.entries(corsHeaders)) {
      res.setHeader(key, value);
    }

    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.setHeader('Allow', 'POST, OPTIONS');
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          error: `Method ${req.method || 'GET'} not allowed on /api/generate-coin. Use POST.`,
        })
      );
      return;
    }

    try {
      const specs = await readJsonBody(req);
      const result = await generateCoinWithCloudflare(specs, env);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify(result));
    } catch (err) {
      const statusCode =
        err && typeof err === 'object' && 'statusCode' in err && typeof err.statusCode === 'number'
          ? err.statusCode
          : 500;
      const message =
        err instanceof Error ? err.message : 'Failed to generate coin image with Cloudflare AI.';
      const prompt =
        err && typeof err === 'object' && 'generatedPrompt' in err && typeof err.generatedPrompt === 'string'
          ? err.generatedPrompt
          : undefined;
      res.statusCode = statusCode;
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify({ error: message, prompt }));
    }
  };
}
