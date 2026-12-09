import React, { useState } from 'react';
import { Sparkles, RefreshCw, AlertCircle, CheckCircle2, SkipForward } from 'lucide-react';
import { AiDesignStatus, CoinShape } from '../../store/useQuoteStore';

export interface AiCoinSpecs {
  productName: string;
  shape: CoinShape;
  shapeLabel: string;
  size: string;
  finish: string;
  finishLabel: string;
  relief: '2d' | '3d';
  edgeStyle: string;
  edgeLabel: string;
  addons: string[];
  unitName: string;
  notes: string;
  side: 'front' | 'back';
  tweakNote?: string;
}

interface AiCoinPreviewCardProps {
  specs: AiCoinSpecs;
  status: AiDesignStatus;
  imageUrl?: string;
  promptUsed?: string;
  errorMessage?: string;
  generationCount: number;
  maxGenerations?: number;
  onGenerate: (tweakNote?: string, sideOverride?: 'front' | 'back') => void;
  onSkip: () => void;
  onChangeSide: (side: 'front' | 'back') => void;
}

const FINISH_PALETTES: Record<string, { primary: string; secondary: string; dark: string; accent: string }> = {
  'antique-brass': { primary: '#C8A24B', secondary: '#E5C97B', dark: '#6E531A', accent: '#FFF3BF' },
  'polished-gold': { primary: '#F5C431', secondary: '#FFE588', dark: '#9B7308', accent: '#FFFFFF' },
  'antique-silver': { primary: '#B4B9BF', secondary: '#E2E6EA', dark: '#545A61', accent: '#F8FAFC' },
  'dual-plated': { primary: '#D8B14A', secondary: '#C5CBD1', dark: '#4B4E54', accent: '#FFCC00' },
};

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildCoinAiPrompt(specs: AiCoinSpecs): string {
  const agency = specs.unitName.trim() || 'Law Enforcement Agency';
  const details = specs.notes.trim() || 'Honor, integrity, tactical emblem seal';
  const tweak = specs.tweakNote?.trim() ? ` Refinement: ${specs.tweakNote.trim()}.` : '';
  const addonsText = specs.addons.length > 0 ? ` Add-ons: ${specs.addons.join(', ')}.` : '';
  return `Top-down flat studio render of a ${specs.size} in ${specs.shapeLabel} custom ${specs.productName} (${specs.side} side), ${specs.finishLabel} metal finish, ${specs.relief.toUpperCase()} sculpted relief with ${specs.edgeLabel}. Agency lettering: "${agency}". Center artwork theme: ${details}.${addonsText}${tweak}`;
}

export function renderConceptCoinDataUrl(specs: AiCoinSpecs): string {
  const palette = FINISH_PALETTES[specs.finish] || FINISH_PALETTES['antique-brass'];
  const titleRaw = (specs.unitName.trim() || 'FRONTLINE AGENCY').toUpperCase();
  const titleLine = escapeXml(titleRaw.length > 26 ? `${titleRaw.slice(0, 24)}...` : titleRaw);
  const subRaw = (specs.side === 'back' ? 'EST. HONOR & SERVICE' : specs.notes.trim() || 'CUSTOM DIE PROOF').toUpperCase();
  const subLine = escapeXml(subRaw.length > 28 ? `${subRaw.slice(0, 26)}...` : subRaw);
  const sizeBadge = escapeXml(`${specs.size} in`);
  const reliefBadge = escapeXml(`${specs.relief.toUpperCase()} · ${specs.edgeLabel.toUpperCase()}`);

  let outerShape = `<circle cx="150" cy="145" r="108" fill="url(#coinMetal)" stroke="${palette.dark}" stroke-width="5" />
    <circle cx="150" cy="145" r="97" fill="none" stroke="${palette.accent}" stroke-width="1.5" stroke-dasharray="${specs.edgeStyle === 'rope' ? '5 3' : specs.edgeStyle === 'reeded' ? '2 2' : 'none'}" opacity="0.85" />
    <circle cx="150" cy="145" r="78" fill="#1B1C16" fill-opacity="0.72" stroke="${palette.secondary}" stroke-width="2" />`;

  if (specs.shape === 'shield') {
    outerShape = `<path d="M150 32 L248 66 V142 C248 205 206 250 150 268 C94 250 52 205 52 142 V66 Z" fill="url(#coinMetal)" stroke="${palette.dark}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M150 44 L236 74 V140 C236 196 199 236 150 253 C101 236 64 196 64 140 V74 Z" fill="#1B1C16" fill-opacity="0.72" stroke="${palette.secondary}" stroke-width="2"/>`;
  } else if (specs.shape === 'star') {
    outerShape = `<polygon points="150,28 181,101 260,109 201,163 218,241 150,201 82,241 99,163 40,109 119,101" fill="url(#coinMetal)" stroke="${palette.dark}" stroke-width="5" stroke-linejoin="round"/>
      <circle cx="150" cy="150" r="56" fill="#1B1C16" fill-opacity="0.76" stroke="${palette.secondary}" stroke-width="2"/>`;
  } else if (specs.shape === 'dog-tag') {
    outerShape = `<rect x="78" y="28" width="144" height="236" rx="34" fill="url(#coinMetal)" stroke="${palette.dark}" stroke-width="5"/>
      <rect x="90" y="40" width="120" height="212" rx="26" fill="#1B1C16" fill-opacity="0.72" stroke="${palette.secondary}" stroke-width="2"/>
      <circle cx="150" cy="60" r="8" fill="#F4F3EA" stroke="${palette.dark}" stroke-width="3"/>`;
  } else if (specs.shape === 'custom') {
    outerShape = `<path d="M150 32 L185 58 L228 50 L236 94 L264 126 L244 166 L252 210 L208 222 L178 256 L136 240 L94 256 L78 214 L42 190 L58 146 L42 104 L78 78 L104 42 Z" fill="url(#coinMetal)" stroke="${palette.dark}" stroke-width="5" stroke-linejoin="round"/>
      <circle cx="150" cy="148" r="66" fill="#1B1C16" fill-opacity="0.74" stroke="${palette.secondary}" stroke-width="2"/>`;
  }

  const centerEmblem =
    specs.side === 'front'
      ? `<path d="M150 105 L178 117 V141 C178 161 166 176 150 183 C134 176 122 161 122 141 V117 Z" fill="url(#coinMetal)" stroke="${palette.accent}" stroke-width="1.8"/>
         <polygon points="150,122 155,134 168,135 158,144 161,156 150,149 139,156 142,144 132,135 145,134" fill="#1B1C16"/>`
      : `<circle cx="150" cy="143" r="34" fill="none" stroke="${palette.secondary}" stroke-width="2.5"/>
         <text x="150" y="147" text-anchor="middle" fill="${palette.accent}" font-family="sans-serif" font-size="11" font-weight="700" letter-spacing="1.5">REVERSE DIE</text>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="600" height="600">
    <defs>
      <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#F7F6F0"/>
        <stop offset="100%" stop-color="#E7ECD2"/>
      </linearGradient>
      <linearGradient id="coinMetal" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${palette.secondary}"/>
        <stop offset="48%" stop-color="${palette.primary}"/>
        <stop offset="100%" stop-color="${palette.dark}"/>
      </linearGradient>
      <filter id="dropShadow" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="${specs.relief === '3d' ? '8' : '4'}" stdDeviation="${specs.relief === '3d' ? '7' : '4'}" flood-color="#1B1C16" flood-opacity="0.28"/>
      </filter>
    </defs>
    <rect width="300" height="300" rx="16" fill="url(#bgGrad)"/>
    <g filter="url(#dropShadow)">${outerShape}</g>
    ${centerEmblem}
    <text x="150" y="92" text-anchor="middle" fill="${palette.accent}" font-family="sans-serif" font-size="9.5" font-weight="700" letter-spacing="0.8">${titleLine}</text>
    <text x="150" y="205" text-anchor="middle" fill="${palette.secondary}" font-family="sans-serif" font-size="8.5" font-weight="600" letter-spacing="0.6">${subLine}</text>
    <rect x="14" y="266" width="84" height="20" rx="5" fill="#1B1C16" fill-opacity="0.85"/>
    <text x="56" y="279" text-anchor="middle" fill="#FFCC00" font-family="sans-serif" font-size="9.5" font-weight="700">${sizeBadge}</text>
    <rect x="146" y="266" width="140" height="20" rx="5" fill="#4A5A1E"/>
    <text x="216" y="279" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="8.5" font-weight="700">${reliefBadge}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const AiCoinPreviewCard: React.FC<AiCoinPreviewCardProps> = ({
  specs,
  status,
  imageUrl,
  promptUsed,
  errorMessage,
  generationCount,
  maxGenerations = 5,
  onGenerate,
  onSkip,
  onChangeSide,
}) => {
  const [tweakNote, setTweakNote] = useState('');
  const remaining = Math.max(0, maxGenerations - generationCount);

  return (
    <div className="bg-white border border-[#C9CDB4] rounded-[10px] p-[14px] flex flex-col gap-[12px] shadow-[0_2px_10px_rgba(74,90,30,0.06)]">
      {/* Header */}
      <div className="flex items-start justify-between gap-[8px]">
        <div className="flex items-center gap-[8px]">
          <div className="w-[32px] h-[32px] rounded-[7px] bg-[#E7ECD2] border border-[#C9CDB4] flex items-center justify-center shrink-0">
            <Sparkles className="w-[16px] h-[16px] text-[#4A5A1E]" />
          </div>
          <div>
            <div className="flex items-center gap-[6px]">
              <h2 className="font-display font-bold text-[14px] uppercase tracking-[0.04em] text-[#1B1C16]">
                Groq AI Coin Preview
              </h2>
              {status === 'ready' && (
                <span className="font-display text-[9px] font-bold uppercase px-[6px] py-[1px] rounded-[3px] bg-[#E7ECD2] text-[#3D4C11] border border-[#C9CDB4]">
                  Ready
                </span>
              )}
              {status === 'skipped' && (
                <span className="font-display text-[9px] font-bold uppercase px-[6px] py-[1px] rounded-[3px] bg-[#F4F3EA] text-[#5E6350] border border-[#D9DCC8]">
                  Skipped
                </span>
              )}
            </div>
            <p className="font-sans text-[11px] text-[#5E6350]">
              {specs.shapeLabel} · {specs.size} in · {specs.finishLabel} · {specs.relief.toUpperCase()}
            </p>
          </div>
        </div>

        {status !== 'skipped' && (
          <button
            type="button"
            onClick={onSkip}
            className="inline-flex items-center gap-[4px] font-sans text-[11px] font-medium text-[#5E6350] hover:text-[#1B1C16] underline underline-offset-2 shrink-0 cursor-pointer"
          >
            <SkipForward className="w-[12px] h-[12px]" />
            <span>Skip</span>
          </button>
        )}
      </div>

      {/* GENERATING STATE */}
      {status === 'generating' && (
        <div className="rounded-[8px] border border-[#D9DCC8] bg-[#FAF9F5] p-[16px] flex flex-col items-center justify-center text-center gap-[10px] min-h-[210px]">
          <div className="w-[44px] h-[44px] rounded-full bg-[#E7ECD2] border border-[#C9CDB4] flex items-center justify-center animate-pulse">
            <Sparkles className="w-[20px] h-[20px] text-[#4A5A1E]" />
          </div>
          <div className="flex flex-col gap-[3px]">
            <span className="font-display font-semibold text-[13px] uppercase text-[#1B1C16]">
              Generating Coin With Groq AI...
            </span>
            <p className="font-sans text-[11.5px] text-[#5E6350] max-w-[260px]">
              Applying {specs.shapeLabel.toLowerCase()} cutout, {specs.size} in scale, and {specs.finishLabel.toLowerCase()} plating.
            </p>
          </div>
          <button
            type="button"
            onClick={onSkip}
            className="mt-[2px] font-sans text-[11.5px] font-semibold text-[#4A5A1E] hover:underline cursor-pointer"
          >
            Skip AI preview & let our artists design for free
          </button>
        </div>
      )}

      {/* IDLE STATE */}
      {status === 'idle' && (
        <div className="rounded-[8px] border border-dashed border-[#C9CDB4] bg-[#FAF9F5] p-[14px] flex flex-col items-center text-center gap-[10px]">
          <p className="font-sans text-[12px] text-[#5E6350]">
            Generate an AI concept preview from your selected specs before sending this quote.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-[8px]">
            <button
              type="button"
              onClick={() => onGenerate(tweakNote)}
              className="h-[36px] px-[14px] bg-[#4A5A1E] text-white font-display font-semibold text-[12px] uppercase tracking-[0.06em] rounded-[6px] hover:bg-[#3D4C11] transition-colors inline-flex items-center gap-[6px] cursor-pointer"
            >
              <Sparkles className="w-[14px] h-[14px]" />
              <span>Generate With Groq AI</span>
            </button>
            <button
              type="button"
              onClick={onSkip}
              className="h-[36px] px-[12px] bg-white border border-[#D9DCC8] text-[#5E6350] font-sans text-[11.5px] font-medium rounded-[6px] hover:text-[#1B1C16] transition-colors cursor-pointer"
            >
              Skip (Artist Design Free)
            </button>
          </div>
        </div>
      )}

      {/* READY STATE */}
      {status === 'ready' && imageUrl && (
        <div className="flex flex-col gap-[10px]">
          {/* Side toggle + preview canvas */}
          <div className="relative rounded-[8px] border border-[#D9DCC8] bg-[#FAF9F5] overflow-hidden flex flex-col items-center p-[10px]">
            <div className="w-full flex items-center justify-between mb-[6px]">
              <div className="inline-flex rounded-[6px] bg-white border border-[#D9DCC8] p-[2px]">
                {(['front', 'back'] as const).map((side) => (
                  <button
                    key={side}
                    type="button"
                    onClick={() => onChangeSide(side)}
                    className={`px-[10px] py-[3px] rounded-[4px] font-display text-[10.5px] uppercase font-semibold transition-colors cursor-pointer ${
                      specs.side === side
                        ? 'bg-[#4A5A1E] text-white'
                        : 'text-[#5E6350] hover:text-[#1B1C16]'
                    }`}
                  >
                    {side}
                  </button>
                ))}
              </div>

              <span className="inline-flex items-center gap-[4px] font-sans text-[11px] font-medium text-[#4A5A1E]">
                <CheckCircle2 className="w-[13px] h-[13px]" />
                <span>Attached to quote</span>
              </span>
            </div>

            <img
              src={imageUrl}
              alt={`AI Coin Concept (${specs.shapeLabel} ${specs.size} in)`}
              className="w-full max-w-[230px] aspect-square object-contain rounded-[8px]"
            />
          </div>

          {promptUsed && (
            <p className="font-sans text-[11px] leading-[15px] text-[#5E6350] bg-[#FAF9F5] border border-[#D9DCC8]/80 rounded-[6px] px-[10px] py-[7px]">
              <strong className="text-[#1B1C16]">Spec brief:</strong> {promptUsed}
            </p>
          )}

          {/* Optional Tweak + Regenerate */}
          <div className="flex items-center gap-[6px]">
            <input
              type="text"
              value={tweakNote}
              onChange={(e) => setTweakNote(e.target.value)}
              placeholder="Tweak concept (e.g. gold border, K9 crest)..."
              className="flex-1 min-w-0 h-[36px] px-[10px] bg-white border border-[#D9DCC8] rounded-[6px] text-[12px] font-sans text-[#1B1C16] focus:outline-none focus:border-[#4A5A1E]"
            />
            <button
              type="button"
              disabled={remaining <= 0}
              onClick={() => onGenerate(tweakNote)}
              className={`h-[36px] px-[12px] rounded-[6px] font-display text-[11px] uppercase font-semibold inline-flex items-center gap-[5px] shrink-0 transition-colors ${
                remaining > 0
                  ? 'bg-[#E7ECD2] text-[#3D4C11] border border-[#C9CDB4] hover:bg-[#dce4bd] cursor-pointer'
                  : 'bg-[#F4F3EA] text-[#5E6350]/60 border border-[#D9DCC8] cursor-not-allowed'
              }`}
            >
              <RefreshCw className="w-[12px] h-[12px]" />
              <span>{remaining > 0 ? `Regenerate (${remaining})` : 'Limit'}</span>
            </button>
          </div>
        </div>
      )}

      {/* ERROR STATE */}
      {status === 'error' && (
        <div className="rounded-[8px] border border-[#B3262E]/30 bg-[#FFF5F5] p-[12px] flex flex-col gap-[8px]">
          <div className="flex items-start gap-[8px]">
            <AlertCircle className="w-[16px] h-[16px] text-[#B3262E] shrink-0 mt-[1px]" />
            <p className="font-sans text-[12px] text-[#1B1C16]">
              {errorMessage || 'Could not generate AI preview right now.'}
            </p>
          </div>
          <div className="flex items-center gap-[8px]">
            <button
              type="button"
              onClick={() => onGenerate(tweakNote)}
              className="h-[34px] px-[12px] bg-[#4A5A1E] text-white font-display text-[11px] uppercase font-semibold rounded-[6px] cursor-pointer"
            >
              Retry Preview
            </button>
            <button
              type="button"
              onClick={onSkip}
              className="h-[34px] px-[12px] bg-white border border-[#D9DCC8] text-[#1B1C16] font-sans text-[11.5px] font-medium rounded-[6px] cursor-pointer"
            >
              Skip & Submit Without Preview
            </button>
          </div>
        </div>
      )}

      {/* SKIPPED STATE (Fallback) */}
      {status === 'skipped' && (
        <div className="rounded-[8px] border border-[#D9DCC8] bg-[#FAF9F5] p-[12px] flex items-center justify-between gap-[10px]">
          <p className="font-sans text-[12px] leading-[16px] text-[#5E6350]">
            AI preview skipped. Our in-house artists will create your custom 3D die proof for free within 24 hours.
          </p>
          <button
            type="button"
            onClick={() => onGenerate(tweakNote)}
            className="h-[32px] px-[10px] bg-white border border-[#C9CDB4] text-[#4A5A1E] font-display text-[10.5px] uppercase font-bold rounded-[5px] hover:bg-[#E7ECD2] transition-colors shrink-0 cursor-pointer"
          >
            Use AI Instead
          </button>
        </div>
      )}
    </div>
  );
};
