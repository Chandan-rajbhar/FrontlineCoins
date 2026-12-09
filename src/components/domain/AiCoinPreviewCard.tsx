import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  SkipForward,
  AlertTriangle,
} from 'lucide-react';
import { AiDesignStatus, CoinShape } from '../../store/useQuoteStore';

export interface AiCoinSpecs {
  productId: string;
  productName: string;
  shape: CoinShape;
  shapeLabel: string;
  customShapeDescription?: string;
  size: string;
  finish: string;
  finishLabel: string;
  relief: '2d' | '3d';
  edgeStyle: string;
  edgeLabel: string;
  addons: string[];
  enamelColors: string[];
  coinText: string;
  designNotes: string;
  artworkStatus: string;
  referenceFileName?: string;
  referenceArtworkDataUrl?: string;
  side: 'front' | 'back';
  tweakNote?: string;
}

export interface ValidationIssue {
  id: string;
  message: string;
  actions?: Array<{
    label: string;
    onClick: () => void;
  }>;
}

interface AiCoinPreviewCardProps {
  specs: AiCoinSpecs;
  confirmedSpecs?: AiCoinSpecs | null;
  validationIssues: ValidationIssue[];
  status: AiDesignStatus;
  imageUrl?: string;
  frontImageUrl?: string;
  backImageUrl?: string;
  assetId?: string;
  frontAssetId?: string;
  backAssetId?: string;
  promptUsed?: string;
  frontPromptUsed?: string;
  backPromptUsed?: string;
  errorMessage?: string;
  backErrorMessage?: string;
  isBackGenerating?: boolean;
  specsOutdated?: boolean;
  generationCount: number;
  maxGenerations?: number;
  onGenerate: (tweakNote?: string, mode?: 'new' | 'regenerate' | 'retry') => void;
  onRetryBack?: () => void;
  onSkip: () => void;
  onChangeSide: (side: 'front' | 'back') => void;
}

const DISALLOWED_ANIMATED_OR_VIDEO_EXT = /\.(gif|svg|svgz|mp4|webm|mov|avi|m4v|mkv)(\?|#|$)/i;

/**
 * Strictly verify that a preview asset URL is a static raster image (PNG, JPEG, or WebP)
 * and never a video, GIF, SVG, or animated stream.
 */
export function isSupportedStaticImageUrl(url?: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;

  if (trimmed.startsWith('data:')) {
    return /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed);
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    return !DISALLOWED_ANIMATED_OR_VIDEO_EXT.test(parsed.pathname);
  } catch {
    return false;
  }
}

export const AiCoinPreviewCard: React.FC<AiCoinPreviewCardProps> = ({
  specs,
  confirmedSpecs,
  validationIssues,
  status,
  imageUrl,
  frontImageUrl,
  backImageUrl,
  assetId,
  frontAssetId,
  backAssetId,
  promptUsed,
  frontPromptUsed,
  backPromptUsed,
  errorMessage,
  backErrorMessage,
  isBackGenerating = false,
  specsOutdated = false,
  generationCount,
  maxGenerations = 5,
  onGenerate,
  onRetryBack,
  onSkip,
  onChangeSide,
}) => {
  const [tweakNote, setTweakNote] = useState('');
  const [frontRenderFailed, setFrontRenderFailed] = useState(false);
  const [backRenderFailed, setBackRenderFailed] = useState(false);

  const resolvedFrontImageUrl = frontImageUrl || imageUrl;
  const resolvedBackImageUrl = backImageUrl;

  useEffect(() => {
    setFrontRenderFailed(false);
  }, [resolvedFrontImageUrl]);

  useEffect(() => {
    setBackRenderFailed(false);
  }, [resolvedBackImageUrl]);

  const remaining = Math.max(0, maxGenerations - generationCount);
  const hasBlockingIssues = validationIssues.length > 0;
  const isGenerating = status === 'generating';
  const isValidFrontImage = !frontRenderFailed && isSupportedStaticImageUrl(resolvedFrontImageUrl);
  const isValidBackImage = !backRenderFailed && isSupportedStaticImageUrl(resolvedBackImageUrl);
  const hasAnyValidImage = isValidFrontImage || isValidBackImage;
  const activeSideImageUrl = specs.side === 'back' ? resolvedBackImageUrl : resolvedFrontImageUrl;
  const activeSideValid = specs.side === 'back' ? isValidBackImage : isValidFrontImage;
  const activeAssetId =
    specs.side === 'back' ? backAssetId || assetId : frontAssetId || assetId;
  const activePromptUsed =
    specs.side === 'back' ? backPromptUsed || promptUsed : frontPromptUsed || promptUsed;
  const displaySpecs = status === 'ready' && confirmedSpecs ? confirmedSpecs : specs;

  const shapeDisplay =
    displaySpecs.shape === 'custom' && displaySpecs.customShapeDescription?.trim()
      ? `${displaySpecs.shapeLabel} (${displaySpecs.customShapeDescription.trim()})`
      : displaySpecs.shapeLabel;

  const colorsDisplay =
    displaySpecs.enamelColors.length > 0
      ? displaySpecs.enamelColors.join(', ')
      : 'All Metal (Default)';

  const textDisplay = displaySpecs.coinText.trim()
    ? `"${displaySpecs.coinText.trim()}"`
    : 'None (Default)';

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
                AI Coin Preview
              </h2>
              {status === 'ready' && hasAnyValidImage && (
                <span className="font-display text-[9px] font-bold uppercase px-[6px] py-[1px] rounded-[3px] bg-[#E7ECD2] text-[#3D4C11] border border-[#C9CDB4]">
                  Static Image
                </span>
              )}
              {status === 'skipped' && (
                <span className="font-display text-[9px] font-bold uppercase px-[6px] py-[1px] rounded-[3px] bg-[#F4F3EA] text-[#5E6350] border border-[#D9DCC8]">
                  Skipped
                </span>
              )}
            </div>
            <p className="font-sans text-[11px] text-[#5E6350]">
              {shapeDisplay} · {displaySpecs.size} in · {displaySpecs.finishLabel} ·{' '}
              {displaySpecs.relief.toUpperCase()}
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

      {/* MISSING / CONTRADICTORY SELECTIONS RESOLUTION PANEL */}
      {hasBlockingIssues && status !== 'skipped' && (
        <div className="rounded-[8px] border border-[#B38F00]/45 bg-[#FFF9DB] p-[12px] flex flex-col gap-[8px]">
          <div className="flex items-start gap-[8px]">
            <AlertTriangle className="w-[16px] h-[16px] text-[#8A6D00] shrink-0 mt-[1px]" />
            <div className="flex flex-col gap-[4px]">
              <span className="font-display text-[11.5px] font-bold uppercase text-[#1B1C16]">
                Resolve Selection Conflict Before Generating
              </span>
              {validationIssues.map((issue) => (
                <div key={issue.id} className="flex flex-col gap-[6px]">
                  <p className="font-sans text-[12px] leading-[16px] text-[#3A3D2E]">
                    {issue.message}
                  </p>
                  {issue.actions && issue.actions.length > 0 && (
                    <div className="flex flex-wrap gap-[6px]">
                      {issue.actions.map((act) => (
                        <button
                          key={act.label}
                          type="button"
                          onClick={act.onClick}
                          className="h-[30px] px-[10px] rounded-[5px] bg-white border border-[#C9CDB4] text-[#4A5A1E] font-display text-[10.5px] uppercase font-bold hover:bg-[#E7ECD2] transition-colors cursor-pointer"
                        >
                          {act.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="pt-[2px] flex justify-end">
            <button
              type="button"
              onClick={onSkip}
              className="font-sans text-[11px] font-medium text-[#5E6350] hover:text-[#1B1C16] underline cursor-pointer"
            >
              Or skip AI preview & let our artists design for free
            </button>
          </div>
        </div>
      )}

      {/* GENERATING STATE */}
      {!hasBlockingIssues && status === 'generating' && (
        <div className="rounded-[8px] border border-[#D9DCC8] bg-[#FAF9F5] p-[16px] flex flex-col items-center justify-center text-center gap-[10px] min-h-[200px]">
          <div className="w-[44px] h-[44px] rounded-full bg-[#E7ECD2] border border-[#C9CDB4] flex items-center justify-center animate-pulse">
            <Sparkles className="w-[20px] h-[20px] text-[#4A5A1E]" />
          </div>
          <div className="flex flex-col gap-[3px]">
            <span className="font-display font-semibold text-[13px] uppercase text-[#1B1C16]">
              Generating Front & Back Previews...
            </span>
            <p className="font-sans text-[11.5px] text-[#5E6350] max-w-[270px]">
              Rendering both sides using your exact {shapeDisplay.toLowerCase()}, {specs.size} in, and{' '}
              {specs.finishLabel.toLowerCase()} selections.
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
      {!hasBlockingIssues && status === 'idle' && (
        <div className="rounded-[8px] border border-dashed border-[#C9CDB4] bg-[#FAF9F5] p-[14px] flex flex-col items-center text-center gap-[10px]">
          <p className="font-sans text-[12px] text-[#5E6350]">
            Generate a still photorealistic coin preview from your confirmed specifications.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-[8px]">
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => onGenerate(tweakNote, 'new')}
              className="h-[36px] px-[14px] bg-[#4A5A1E] text-white font-display font-semibold text-[12px] uppercase tracking-[0.06em] rounded-[6px] hover:bg-[#3D4C11] transition-colors inline-flex items-center gap-[6px] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Sparkles className="w-[14px] h-[14px]" />
              <span>Generate Coin Preview</span>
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

      {/* READY STATE WITH STATIC IMAGE VALIDATION & SIDE-BY-SIDE CONFIRMED SPECS */}
      {!hasBlockingIssues && status === 'ready' && hasAnyValidImage && (
        <div className="flex flex-col gap-[10px]">
          <div className="rounded-[8px] border border-[#D9DCC8] bg-[#FAF9F5] p-[10px] flex flex-col gap-[8px]">
            {/* Top Bar: Side Toggle + Verified Tag */}
            <div className="w-full flex items-center justify-between">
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

            {specsOutdated && (
              <div className="rounded-[6px] border border-[#D4A017]/50 bg-[#FFFBE6] px-[9px] py-[6px] font-sans text-[11px] leading-[15px] text-[#7A5B00]">
                Selections changed since this preview was generated. Showing your saved quote preview — click{' '}
                <strong>Regenerate</strong> to apply updates.
              </div>
            )}

            {/* Responsive Preview Image + Confirmed Specs Side-by-Side */}
            <div className="grid grid-cols-1 min-[370px]:grid-cols-[148px_1fr] gap-[10px] items-start">
              <div className="bg-white border border-[#D9DCC8] rounded-[6px] p-[6px] flex flex-col items-center justify-center gap-[4px] min-h-[152px]">
                {activeSideValid && activeSideImageUrl ? (
                  <>
                    <img
                      src={activeSideImageUrl}
                      alt={`Photorealistic coin ${specs.side} preview (${shapeDisplay}, ${displaySpecs.size} in)`}
                      onError={() =>
                        specs.side === 'back'
                          ? setBackRenderFailed(true)
                          : setFrontRenderFailed(true)
                      }
                      className="w-full max-w-[140px] aspect-square object-contain rounded-[4px]"
                    />
                    <span className="font-sans text-[10px] text-[#5E6350] text-center">
                      {specs.side === 'back' ? 'Back (Reverse)' : 'Front (Obverse)'} view · Saved preview
                    </span>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center text-center gap-[6px] p-[8px]">
                    <span className="font-sans text-[10.5px] text-[#5E6350] leading-[14px]">
                      {isBackGenerating
                        ? 'Generating Back (Reverse) preview...'
                        : backErrorMessage || 'Back (Reverse) preview not generated yet.'}
                    </span>
                    {onRetryBack && (
                      <button
                        type="button"
                        disabled={isBackGenerating || isGenerating}
                        onClick={onRetryBack}
                        className="h-[28px] px-[10px] rounded-[5px] bg-[#4A5A1E] text-white font-display text-[10px] uppercase font-semibold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {isBackGenerating
                          ? 'Generating...'
                          : backErrorMessage
                          ? 'Retry Back'
                          : 'Generate Back'}
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Confirmed Settings Sent to Model */}
              <div className="bg-white border border-[#D9DCC8] rounded-[6px] p-[8px] flex flex-col gap-[3px] text-[11px] leading-[15px]">
                <span className="font-display text-[10px] font-bold uppercase tracking-wider text-[#4A5A1E] border-b border-[#D9DCC8]/70 pb-[3px] mb-[1px]">
                  Confirmed Specs Used
                </span>
                {activeAssetId && (
                  <div>
                    <span className="text-[#5E6350]">Asset ID:</span>{' '}
                    <strong className="text-[#1B1C16] font-medium">{activeAssetId}</strong>
                  </div>
                )}
                <div>
                  <span className="text-[#5E6350]">Type:</span>{' '}
                  <strong className="text-[#1B1C16] font-medium">{displaySpecs.productName}</strong>
                </div>
                <div>
                  <span className="text-[#5E6350]">Shape:</span>{' '}
                  <strong className="text-[#1B1C16] font-medium">{shapeDisplay}</strong>
                </div>
                <div>
                  <span className="text-[#5E6350]">Size / View:</span>{' '}
                  <strong className="text-[#1B1C16] font-medium">
                    {displaySpecs.size} in · {specs.side}
                  </strong>
                </div>
                <div>
                  <span className="text-[#5E6350]">Finish:</span>{' '}
                  <strong className="text-[#1B1C16] font-medium">{displaySpecs.finishLabel}</strong>
                </div>
                <div>
                  <span className="text-[#5E6350]">Relief / Edge:</span>{' '}
                  <strong className="text-[#1B1C16] font-medium">
                    {displaySpecs.relief.toUpperCase()} · {displaySpecs.edgeLabel}
                  </strong>
                </div>
                <div>
                  <span className="text-[#5E6350]">Colors:</span>{' '}
                  <strong className="text-[#1B1C16] font-medium">{colorsDisplay}</strong>
                </div>
                <div className="break-words">
                  <span className="text-[#5E6350]">Text:</span>{' '}
                  <strong className="text-[#1B1C16] font-medium">{textDisplay}</strong>
                </div>
                {displaySpecs.referenceFileName && (
                  <div className="truncate">
                    <span className="text-[#5E6350]">Ref art:</span>{' '}
                    <strong className="text-[#1B1C16] font-medium">
                      {displaySpecs.referenceFileName}
                    </strong>
                  </div>
                )}
              </div>
            </div>
          </div>

          {activePromptUsed && (
            <p className="font-sans text-[11px] leading-[15px] text-[#5E6350] bg-[#FAF9F5] border border-[#D9DCC8]/80 rounded-[6px] px-[10px] py-[7px]">
              <strong className="text-[#1B1C16]">Prompt sent ({specs.side}):</strong>{' '}
              {activePromptUsed}
            </p>
          )}

          {/* Optional Tweak + Regenerate */}
          <div className="flex items-center gap-[6px]">
            <input
              type="text"
              value={tweakNote}
              onChange={(e) => setTweakNote(e.target.value)}
              placeholder="Tweak detail (e.g. deeper brass patina)..."
              className="flex-1 min-w-0 h-[36px] px-[10px] bg-white border border-[#D9DCC8] rounded-[6px] text-[12px] font-sans text-[#1B1C16] focus:outline-none focus:border-[#4A5A1E]"
            />
            <button
              type="button"
              disabled={isGenerating || remaining <= 0}
              onClick={() => onGenerate(tweakNote, 'regenerate')}
              className={`h-[36px] px-[12px] rounded-[6px] font-display text-[11px] uppercase font-semibold inline-flex items-center gap-[5px] shrink-0 transition-colors ${
                !isGenerating && remaining > 0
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

      {/* UNSUPPORTED FORMAT OR GENERATION ERROR STATE */}
      {!hasBlockingIssues &&
        (status === 'error' || (status === 'ready' && !hasAnyValidImage)) && (
          <div className="rounded-[8px] border border-[#B3262E]/30 bg-[#FFF5F5] p-[12px] flex flex-col gap-[8px]">
            <div className="flex items-start gap-[8px]">
              <AlertCircle className="w-[16px] h-[16px] text-[#B3262E] shrink-0 mt-[1px]" />
              <div className="flex flex-col gap-[4px] min-w-0">
                <p className="font-sans text-[12px] leading-[17px] text-[#1B1C16]">
                  {status === 'ready' && !hasAnyValidImage
                    ? 'Returned asset was rejected because it is not a supported static raster image (PNG, JPEG, or WebP).'
                    : errorMessage || 'Could not generate a static photorealistic coin preview.'}
                </p>
                {promptUsed && (
                  <div className="font-sans text-[11px] leading-[15px] text-[#5E6350] bg-white/80 border border-[#D9DCC8] rounded-[5px] p-[8px] mt-[2px]">
                    <strong className="text-[#1B1C16]">Prompt built from your specs:</strong>{' '}
                    {promptUsed}
                  </div>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-[8px]">
              <button
                type="button"
                disabled={isGenerating}
                onClick={() => onGenerate(tweakNote, 'retry')}
                className="h-[34px] px-[12px] bg-[#4A5A1E] text-white font-display text-[11px] uppercase font-semibold rounded-[6px] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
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
            disabled={isGenerating}
            onClick={() => onGenerate(tweakNote, 'new')}
            className="h-[32px] px-[10px] bg-white border border-[#C9CDB4] text-[#4A5A1E] font-display text-[10.5px] uppercase font-bold rounded-[5px] hover:bg-[#E7ECD2] transition-colors shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            Use AI Instead
          </button>
        </div>
      )}
    </div>
  );
};
