const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-120b';
const FALLBACK_GROQ_MODEL = 'llama-3.1-8b-instant';

const FINISH_PALETTES = {
  'antique-brass': {
    light: '#E9CF82',
    mid: '#C49A3A',
    dark: '#674B12',
    rimStroke: '#4D370A',
    highlight: '#FFF4C8',
  },
  'polished-gold': {
    light: '#FFF0A6',
    mid: '#F4BE2A',
    dark: '#9C7005',
    rimStroke: '#6E4E02',
    highlight: '#FFFFFF',
  },
  'antique-silver': {
    light: '#EAEEF2',
    mid: '#AEB5BD',
    dark: '#4F565E',
    rimStroke: '#363B42',
    highlight: '#FFFFFF',
  },
  'dual-plated': {
    light: '#FFE799',
    mid: '#D3A942',
    dark: '#494E54',
    rimStroke: '#32363B',
    highlight: '#FFFFFF',
  },
};

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sanitizeSvgFragments(rawSvg) {
  if (typeof rawSvg !== 'string') return '';
  let cleaned = rawSvg
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/<image[\s\S]*?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/(href|xlink:href)\s*=\s*["']https?:\/\/[^"']*["']/gi, '');

  // If the model wrapped it in an <svg> tag, extract its inner contents
  const innerMatch = cleaned.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
  if (innerMatch) {
    cleaned = innerMatch[1];
  }
  return cleaned.trim();
}

function sanitizeColor(color, fallback) {
  if (typeof color !== 'string') return fallback;
  const trimmed = color.trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) return trimmed;
  return fallback;
}

function getEdgeAttributes(edgeStyle) {
  switch (edgeStyle) {
    case 'rope':
      return { dash: '6 3', width: '3.2' };
    case 'diamond':
      return { dash: '2.5 2.5', width: '3.8' };
    case 'reeded':
      return { dash: '1.5 2', width: '4' };
    default:
      return { dash: 'none', width: '2.2' };
  }
}

function getShapeGeometry(shape, customSilhouette) {
  // Exact mathematical shells matching QuoteBuilderScreen ShapeOutlineSvg
  if (shape === 'shield') {
    return {
      outerPath: 'M150 28 L252 64 V142 C252 206 209 252 150 272 C91 252 48 206 48 142 V64 Z',
      bezelPath: 'M150 38 L242 70 V141 C242 200 203 242 150 260 C97 242 58 200 58 141 V70 Z',
      innerPath: 'M150 47 L233 76 V140 C233 194 198 232 150 249 C102 232 67 194 67 140 V76 Z',
      type: 'path',
      topY: 79,
      bottomY: 215,
      maxTopChars: 20,
      maxBottomChars: 20,
      emblemBox: { x: 96, y: 90, size: 108 },
      hasCurvedText: false,
      chainHole: false,
    };
  }

  if (shape === 'star') {
    return {
      outerPath: 'M150 26 L183 98 L262 108 L204 162 L219 241 L150 203 L81 241 L96 162 L38 108 L117 98 Z',
      bezelPath: 'M150 39 L179 103 L248 112 L197 159 L210 228 L150 195 L90 228 L103 159 L52 112 L121 103 Z',
      innerCircle: { cx: 150, cy: 147, r: 58 },
      type: 'star',
      topY: 112,
      bottomY: 189,
      maxTopChars: 15,
      maxBottomChars: 15,
      emblemBox: { x: 112, y: 114, size: 76 },
      hasCurvedText: false,
      chainHole: false,
    };
  }

  if (shape === 'dog-tag') {
    return {
      outerPath: 'M102 26 H198 A28 28 0 0 1 226 54 V240 A28 28 0 0 1 198 268 H102 A28 28 0 0 1 74 240 V54 A28 28 0 0 1 102 26 Z',
      bezelPath: 'M105 35 H195 A21 21 0 0 1 216 56 V238 A21 21 0 0 1 195 259 H105 A21 21 0 0 1 84 238 V56 A21 21 0 0 1 105 35 Z',
      innerPath: 'M108 43 H192 A15 15 0 0 1 207 58 V236 A15 15 0 0 1 192 251 H108 A15 15 0 0 1 93 236 V58 A15 15 0 0 1 108 43 Z',
      type: 'path',
      topY: 94,
      bottomY: 226,
      maxTopChars: 16,
      maxBottomChars: 16,
      emblemBox: { x: 100, y: 104, size: 100 },
      hasCurvedText: false,
      chainHole: true,
    };
  }

  if (shape === 'custom') {
    // Allow explicit geometric custom silhouettes if requested by customer prompt
    if (customSilhouette === 'hexagon') {
      return {
        outerPath: 'M150 28 L254 88 V206 L150 266 L46 206 V88 Z',
        bezelPath: 'M150 38 L245 93 V201 L150 256 L55 201 V93 Z',
        innerPath: 'M150 47 L237 98 V196 L150 247 L63 196 V98 Z',
        type: 'path',
        topY: 85,
        bottomY: 215,
        maxTopChars: 18,
        maxBottomChars: 18,
        emblemBox: { x: 98, y: 94, size: 104 },
        hasCurvedText: false,
        chainHole: false,
      };
    }
    if (customSilhouette === 'octagon') {
      return {
        outerPath: 'M104 32 H196 L262 98 V190 L196 256 H104 L38 190 V98 Z',
        bezelPath: 'M108 41 H192 L253 102 V186 L192 247 H108 L47 186 V102 Z',
        innerPath: 'M112 50 H188 L244 106 V182 L188 238 H112 L56 182 V106 Z',
        type: 'path',
        topY: 80,
        bottomY: 216,
        maxTopChars: 18,
        maxBottomChars: 18,
        emblemBox: { x: 98, y: 92, size: 104 },
        hasCurvedText: false,
        chainHole: false,
      };
    }
    if (customSilhouette === 'oval') {
      return {
        outerPath: 'M150 28 A86 118 0 1 1 149.9 28 Z',
        bezelPath: 'M150 37 A77 109 0 1 1 149.9 37 Z',
        innerPath: 'M150 45 A69 101 0 1 1 149.9 45 Z',
        type: 'path',
        topY: 82,
        bottomY: 222,
        maxTopChars: 17,
        maxBottomChars: 17,
        emblemBox: { x: 96, y: 92, size: 108 },
        hasCurvedText: false,
        chainHole: false,
      };
    }
    if (customSilhouette === 'diamond') {
      return {
        outerPath: 'M150 24 L268 146 L150 268 L32 146 Z',
        bezelPath: 'M150 37 L255 146 L150 255 L45 146 Z',
        innerPath: 'M150 49 L243 146 L150 243 L57 146 Z',
        type: 'path',
        topY: 96,
        bottomY: 204,
        maxTopChars: 14,
        maxBottomChars: 14,
        emblemBox: { x: 106, y: 102, size: 88 },
        hasCurvedText: false,
        chainHole: false,
      };
    }
    if (customSilhouette === 'cross') {
      return {
        outerPath: 'M110 28 H190 V106 H268 V186 H190 V264 H110 V186 H32 V106 H110 Z',
        bezelPath: 'M118 36 H182 V114 H260 V178 H182 V256 H118 V178 H40 V114 H118 Z',
        innerPath: 'M126 44 H174 V122 H252 V170 H174 V248 H126 V170 H48 V122 H126 Z',
        type: 'path',
        topY: 82,
        bottomY: 218,
        maxTopChars: 12,
        maxBottomChars: 12,
        emblemBox: { x: 105, y: 100, size: 90 },
        hasCurvedText: false,
        chainHole: false,
      };
    }

    // Default Custom Cutout scalloped silhouette matching QuoteBuilderScreen icon
    return {
      outerPath:
        'M150 28 L186 56 L232 46 L242 92 L270 124 L247 166 L256 212 L210 226 L178 258 L132 240 L90 258 L72 216 L34 193 L52 148 L34 102 L72 74 L100 38 Z',
      bezelPath:
        'M150 38 L183 64 L225 55 L234 97 L259 126 L238 164 L246 206 L204 218 L175 248 L133 231 L95 248 L79 209 L44 189 L61 148 L44 106 L79 80 L104 47 Z',
      innerCircle: { cx: 150, cy: 146, r: 72 },
      type: 'custom-crest',
      topY: 98,
      bottomY: 198,
      maxTopChars: 18,
      maxBottomChars: 18,
      emblemBox: { x: 104, y: 102, size: 92 },
      hasCurvedText: false,
      chainHole: false,
    };
  }

  // Round (default)
  return {
    type: 'round',
    cx: 150,
    cy: 146,
    outerR: 112,
    bezelR: 101,
    innerR: 81,
    topY: 84,
    bottomY: 212,
    maxTopChars: 24,
    maxBottomChars: 24,
    emblemBox: { x: 96, y: 92, size: 108 },
    hasCurvedText: true,
    chainHole: false,
  };
}

function clampLabel(text, maxChars) {
  const clean = String(text || '').trim().toUpperCase();
  if (!clean) return '';
  return clean.length > maxChars ? `${clean.slice(0, maxChars - 2).trim()}..` : clean;
}

function assembleAccurateCoinSvg({ specs, design }) {
  const palette = FINISH_PALETTES[specs.finish] || FINISH_PALETTES['antique-brass'];
  const edge = getEdgeAttributes(specs.edgeStyle);
  const geom = getShapeGeometry(specs.shape, design.customSilhouette);
  const is3d = specs.relief !== '2d';

  const fieldColor = sanitizeColor(design.enamel?.fieldColor, '#1C2119');
  const ringColor = sanitizeColor(design.enamel?.ringColor, '#2A331C');
  const accentColor = sanitizeColor(design.enamel?.accentColor, palette.highlight);
  const textColor = sanitizeColor(design.enamel?.textColor, palette.highlight);

  const topText = escapeXml(
    clampLabel(design.topText || specs.unitName || 'FRONTLINE AGENCY', geom.maxTopChars)
  );
  const bottomText = escapeXml(
    clampLabel(
      design.bottomText || (specs.side === 'back' ? 'REVERSE DIE PROOF' : 'HONOR & INTEGRITY'),
      geom.maxBottomChars
    )
  );

  const centerArtwork =
    sanitizeSvgFragments(design.centerSvg) ||
    `<path d="M50 14 L78 26 V52 C78 72 66 84 50 90 C34 84 22 72 22 52 V26 Z" fill="url(#coinMetal)" stroke="${accentColor}" stroke-width="2.5"/><polygon points="50,32 55,44 68,45 58,54 61,67 50,60 39,67 42,54 32,45 45,44" fill="${fieldColor}"/>`;

  const sizeBadge = escapeXml(`${specs.size || '1.75'} IN`);
  const shapeReliefBadge = escapeXml(
    `${specs.shapeLabel || specs.shape || 'ROUND'} · ${String(specs.relief || '3d').toUpperCase()}`
  ).toUpperCase();

  let clipMarkup = '';
  let coinShellMarkup = '';

  if (geom.type === 'round') {
    clipMarkup = `<circle cx="${geom.cx}" cy="${geom.cy}" r="${geom.innerR - 1}" />`;
    coinShellMarkup = `
      <circle cx="${geom.cx}" cy="${geom.cy}" r="${geom.outerR}" fill="url(#coinMetal)" stroke="${palette.rimStroke}" stroke-width="5" />
      <circle cx="${geom.cx}" cy="${geom.cy}" r="${geom.bezelR}" fill="${ringColor}" stroke="${palette.light}" stroke-width="${edge.width}" stroke-dasharray="${edge.dash}" />
      <circle cx="${geom.cx}" cy="${geom.cy}" r="${geom.innerR}" fill="${fieldColor}" stroke="url(#coinMetal)" stroke-width="3" />
    `;
  } else if (geom.type === 'star' || geom.type === 'custom-crest') {
    const ic = geom.innerCircle;
    clipMarkup = `<circle cx="${ic.cx}" cy="${ic.cy}" r="${ic.r - 1}" />`;
    coinShellMarkup = `
      <path d="${geom.outerPath}" fill="url(#coinMetal)" stroke="${palette.rimStroke}" stroke-width="5" stroke-linejoin="round" />
      <path d="${geom.bezelPath}" fill="none" stroke="${palette.highlight}" stroke-width="${edge.width}" stroke-dasharray="${edge.dash}" stroke-linejoin="round" opacity="0.85" />
      <circle cx="${ic.cx}" cy="${ic.cy}" r="${ic.r + 7}" fill="${ringColor}" stroke="url(#coinMetal)" stroke-width="3" />
      <circle cx="${ic.cx}" cy="${ic.cy}" r="${ic.r}" fill="${fieldColor}" stroke="${palette.light}" stroke-width="2" />
    `;
  } else {
    clipMarkup = `<path d="${geom.innerPath}" />`;
    coinShellMarkup = `
      <path d="${geom.outerPath}" fill="url(#coinMetal)" stroke="${palette.rimStroke}" stroke-width="5" stroke-linejoin="round" />
      <path d="${geom.bezelPath}" fill="${ringColor}" stroke="${palette.light}" stroke-width="${edge.width}" stroke-dasharray="${edge.dash}" stroke-linejoin="round" />
      <path d="${geom.innerPath}" fill="${fieldColor}" stroke="url(#coinMetal)" stroke-width="2.5" stroke-linejoin="round" />
    `;
  }

  let letteringMarkup = '';
  if (geom.hasCurvedText) {
    letteringMarkup = `
      <defs>
        <path id="topArc" d="M 59,146 A 91,91 0 1,1 241,146" />
        <path id="bottomArc" d="M 62,158 A 90,90 0 0,0 238,158" />
      </defs>
      <text fill="${textColor}" font-family="sans-serif" font-size="9.5" font-weight="700" letter-spacing="1.2">
        <textPath href="#topArc" startOffset="50%" text-anchor="middle">${topText}</textPath>
      </text>
      <text fill="${textColor}" font-family="sans-serif" font-size="8.5" font-weight="700" letter-spacing="1.1">
        <textPath href="#bottomArc" startOffset="50%" text-anchor="middle">${bottomText}</textPath>
      </text>
    `;
  } else {
    letteringMarkup = `
      <text x="150" y="${geom.topY}" text-anchor="middle" fill="${textColor}" font-family="sans-serif" font-size="8.5" font-weight="700" letter-spacing="0.8">${topText}</text>
      <text x="150" y="${geom.bottomY}" text-anchor="middle" fill="${textColor}" font-family="sans-serif" font-size="8" font-weight="700" letter-spacing="0.7">${bottomText}</text>
    `;
  }

  const chainHoleMarkup = geom.chainHole
    ? `<circle cx="150" cy="56" r="8" fill="#F4F3EA" stroke="${palette.dark}" stroke-width="3" />`
    : '';

  const eb = geom.emblemBox;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="600" height="600">
    <defs>
      <linearGradient id="bgStudio" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FAF9F5"/>
        <stop offset="100%" stop-color="#E9EDD7"/>
      </linearGradient>
      <linearGradient id="coinMetal" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${palette.light}"/>
        <stop offset="48%" stop-color="${palette.mid}"/>
        <stop offset="100%" stop-color="${palette.dark}"/>
      </linearGradient>
      <filter id="coinReliefShadow" x="-18%" y="-18%" width="136%" height="136%">
        <feDropShadow dx="0" dy="${is3d ? '8' : '3'}" stdDeviation="${is3d ? '7' : '3.5'}" flood-color="#1B1C16" flood-opacity="${is3d ? '0.32' : '0.18'}"/>
      </filter>
      <clipPath id="coinFaceClip">
        ${clipMarkup}
      </clipPath>
    </defs>
    <rect width="300" height="300" rx="14" fill="url(#bgStudio)"/>
    <g filter="url(#coinReliefShadow)">
      ${coinShellMarkup}
      <g clip-path="url(#coinFaceClip)">
        <svg x="${eb.x}" y="${eb.y}" width="${eb.size}" height="${eb.size}" viewBox="0 0 100 100">
          ${centerArtwork}
        </svg>
        ${letteringMarkup}
      </g>
      ${chainHoleMarkup}
    </g>
    <rect x="12" y="274" width="68" height="18" rx="4" fill="#1B1C16"/>
    <text x="46" y="286" text-anchor="middle" fill="#FFCC00" font-family="sans-serif" font-size="8.5" font-weight="700">${sizeBadge}</text>
    <rect x="148" y="274" width="140" height="18" rx="4" fill="#4A5A1E"/>
    <text x="218" y="286" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="8" font-weight="700">${shapeReliefBadge}</text>
  </svg>`;

  return svg;
}

export function buildGroqCoinPrompt(specs) {
  const agency = (specs.unitName || '').trim() || 'Law Enforcement Agency';
  const details = (specs.notes || '').trim() || 'Honor, integrity, tactical badge seal';
  const sideText = specs.side === 'back' ? 'reverse (back) side' : 'obverse (front) side';
  const addonsText =
    Array.isArray(specs.addons) && specs.addons.length > 0
      ? ` Add-ons: ${specs.addons.join(', ')}.`
      : '';
  const tweakText = (specs.tweakNote || '').trim()
    ? ` Adjustment requested: ${specs.tweakNote.trim()}.`
    : '';

  return [
    `Custom ${specs.size || '1.75'} in ${specs.shapeLabel || specs.shape || 'Round'} ${specs.productName || 'Challenge Coin'} (${sideText})`,
    `with ${specs.finishLabel || specs.finish || 'Antique brass'} plating,`,
    `${String(specs.relief || '3d').toUpperCase()} sculpted relief, and ${specs.edgeLabel || specs.edgeStyle || 'rope edge'}.`,
    `Agency lettering: "${agency}".`,
    `Center emblem & notes: ${details}.${addonsText}${tweakText}`,
  ].join(' ');
}

async function callGroqChat({ apiKey, model, specs, specSummary }) {
  const systemPrompt = [
    'You are an expert custom law enforcement & military challenge coin vector artist.',
    'The outer coin silhouette, metallic rim gradients, and shape clipping are already fixed to match the exact shape chosen by the customer.',
    'Your job is to design the custom interior colors, banner text, and detailed center emblem SVG artwork inside a normalized 100x100 coordinate box (viewBox="0 0 100 100").',
    'Return ONLY a valid JSON object with these keys:',
    '1) "designBrief": 1-2 sentence art summary explaining how the artwork matches the customer specifications.',
    '2) "customSilhouette": ONLY relevant when shape is "custom" — pick one of "scalloped", "hexagon", "octagon", "oval", "diamond", "cross" based on customer notes (otherwise "scalloped").',
    '3) "topText": concise uppercase agency/unit lettering (max 18 chars).',
    '4) "bottomText": concise uppercase motto, year, or side label (max 18 chars).',
    '5) "enamel": { "fieldColor": "#hex", "ringColor": "#hex", "accentColor": "#hex", "textColor": "#hex" } with crisp high-contrast tactical/enamel colors matching the prompt (e.g. Thin Blue Line blue, tactical black, crimson red, olive drab, gold).',
    '6) "centerSvg": valid inner SVG vector elements ONLY (<path>, <polygon>, <circle>, <ellipse>, <rect>, <line>, <polyline>, <g>) drawn in 0..100 x 0..100 coordinates, depicting the exact emblem/theme requested by the customer (e.g. eagle, K9 dog, sheriff star, Maltese cross, scales of justice, flag, shield, tactical emblem, reverse motto crest). Keep artwork centered inside x:14..86, y:14..86 with crisp metallic/enamel fills and strokes. Do NOT include <svg>, <text>, <script>, or external URLs.',
  ].join('\n');

  const userMessage = [
    'Generate the coin design spec matching EVERY selected customer field:',
    `- Product: ${specs.productName || 'Challenge Coins'}`,
    `- Selected Shape: ${specs.shapeLabel || specs.shape || 'Round'} (id: ${specs.shape || 'round'})`,
    `- Size: ${specs.size || '1.75'} in`,
    `- Finish / Plating: ${specs.finishLabel || specs.finish || 'Antique brass'}`,
    `- Relief: ${String(specs.relief || '3d').toUpperCase()}`,
    `- Edge Style: ${specs.edgeLabel || specs.edgeStyle || 'Rope edge'}`,
    `- Side Being Designed: ${specs.side === 'back' ? 'Back (Reverse)' : 'Front (Obverse)'}`,
    `- Optional Add-ons: ${Array.isArray(specs.addons) && specs.addons.length ? specs.addons.join(', ') : 'None'}`,
    `- Agency / Unit Name: ${specs.unitName || 'Law Enforcement Agency'}`,
    `- Customer Design Notes / Inscription: ${specs.notes || 'Classic eagle and star crest'}`,
    specs.tweakNote ? `- Customer Refinement / Custom Request: ${specs.tweakNote}` : '',
    `- Summary: ${specSummary}`,
  ]
    .filter(Boolean)
    .join('\n');

  const response = await fetch(GROQ_CHAT_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.45,
      max_tokens: 3000,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
    }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const errMsg = payload?.error?.message || `Groq API returned ${response.status}`;
    const errCode = payload?.error?.code || '';
    const err = new Error(errMsg);
    err.statusCode = response.status;
    err.groqCode = errCode;
    throw err;
  }

  const content = payload?.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('Groq returned an empty response.');
  }

  const parsed = JSON.parse(content);
  const assembledSvg = assembleAccurateCoinSvg({ specs, design: parsed });

  return {
    imageUrl: `data:image/svg+xml;utf8,${encodeURIComponent(assembledSvg)}`,
    prompt:
      typeof parsed?.designBrief === 'string' && parsed.designBrief.trim()
        ? parsed.designBrief.trim()
        : specSummary,
    model,
  };
}

export async function generateCoinWithGroq(specs, env = process.env) {
  const apiKey = (env.GROQ_API_KEY || '').trim();
  if (!apiKey || apiKey === 'your_groq_api_key_here') {
    const error = new Error(
      'GROQ_API_KEY is not configured. Add GROQ_API_KEY to your .env file and restart the dev server.'
    );
    error.statusCode = 503;
    throw error;
  }

  const primaryModel = (env.GROQ_MODEL || DEFAULT_GROQ_MODEL).trim();
  const specSummary = buildGroqCoinPrompt(specs);

  try {
    return await callGroqChat({
      apiKey,
      model: primaryModel,
      specs,
      specSummary,
    });
  } catch (err) {
    const canFallback =
      primaryModel !== FALLBACK_GROQ_MODEL &&
      err &&
      typeof err === 'object' &&
      (err.groqCode === 'model_not_found' || err.statusCode === 404);

    if (canFallback) {
      return await callGroqChat({
        apiKey,
        model: FALLBACK_GROQ_MODEL,
        specs,
        specSummary,
      });
    }
    throw err;
  }
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error('Request payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON request body'));
      }
    });
    req.on('error', reject);
  });
}

export function createGroqCoinMiddleware(env = process.env) {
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
      const result = await generateCoinWithGroq(specs, env);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(result));
    } catch (err) {
      const statusCode =
        err && typeof err === 'object' && 'statusCode' in err && typeof err.statusCode === 'number'
          ? err.statusCode
          : 500;
      const message = err instanceof Error ? err.message : 'Failed to generate coin design with Groq.';
      res.statusCode = statusCode;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: message }));
    }
  };
}
