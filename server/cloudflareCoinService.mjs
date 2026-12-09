const DEFAULT_CLOUDFLARE_MODEL = '@cf/black-forest-labs/flux-1-schnell';
const ALLOWED_STATIC_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);

function detectStaticRasterMime(buffer) {
  if (!buffer || buffer.length < 12) return null;
  // PNG: 89 50 4E 47
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'image/png';
  }
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  // WebP: RIFF....WEBP (reject animated WebP VP8X animation bit)
  if (
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    if (
      buffer.toString('ascii', 12, 16) === 'VP8X' &&
      buffer.length > 20 &&
      (buffer[20] & 0x02) !== 0
    ) {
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
      'CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN is not configured. Add both to your .env file and restart the dev server.'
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
  let buffer = null;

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
      buffer = Buffer.from(base64Image.trim(), 'base64');
    }
  } else {
    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      const err = new Error(errText || `Cloudflare Workers AI returned ${response.status}`);
      err.statusCode = response.status;
      err.generatedPrompt = prompt;
      throw err;
    }
    buffer = Buffer.from(await response.arrayBuffer());
  }

  const detectedMime = detectStaticRasterMime(buffer);
  if (!detectedMime || !ALLOWED_STATIC_IMAGE_MIMES.has(detectedMime)) {
    const err = new Error(
      'Cloudflare Workers AI returned an unsupported or non-static asset format (only static PNG, JPEG, or WebP images are permitted).'
    );
    err.statusCode = 502;
    err.generatedPrompt = prompt;
    throw err;
  }

  return {
    imageUrl: `data:${detectedMime};base64,${buffer.toString('base64')}`,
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

export function createCloudflareCoinMiddleware(env = process.env) {
  return async (req, res, next) => {
    const urlPath = (req.url || '').split('?')[0];
    if (urlPath !== '/api/generate-coin') {
      return next();
    }

    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Method not allowed. Use POST.' }));
      return;
    }

    try {
      const specs = await readJsonBody(req);
      const result = await generateCoinWithCloudflare(specs, env);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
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
      res.end(JSON.stringify({ error: message, prompt }));
    }
  };
}
