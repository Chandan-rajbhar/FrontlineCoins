import { create } from 'zustand';
import { persist, createJSONStorage, StateStorage } from 'zustand/middleware';

export type CoinShape = 'round' | 'shield' | 'star' | 'dog-tag' | 'custom';
export type AiDesignStatus = 'idle' | 'generating' | 'ready' | 'error' | 'skipped';

export interface ConfirmedCoinSpecsSnapshot {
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
  side: 'front' | 'back';
  tweakNote?: string;
}

export interface QuoteDraft {
  id: string;
  createdAt: string;
  updatedAt: string;
  submitted?: boolean;
  categorySlug: string;
  shape: CoinShape;
  customShapeDescription?: string;
  size: string;
  quantity: number;
  finishId: string;
  relief: '2d' | '3d';
  edgeStyle: string;
  addons: string[];
  enamelColors: string[];
  coinText: string;
  designNotes: string;
  artworkStatus: string;
  artworkUploaded: boolean;
  artworkFileName?: string;
  referenceArtworkDataUrl?: string;
  aiPrompt?: string;
  aiGeneratedImageUrl?: string;
  aiFrontImageUrl?: string;
  aiBackImageUrl?: string;
  aiAssetId?: string;
  aiFrontAssetId?: string;
  aiBackAssetId?: string;
  aiFrontPrompt?: string;
  aiBackPrompt?: string;
  aiError?: string;
  aiBackError?: string;
  aiDesignSide: 'front' | 'back';
  aiStatus: AiDesignStatus;
  aiGenerationCount: number;
  generatedSpecKey?: string;
  specsModifiedAfterPreview?: boolean;
  confirmedSpecs?: ConfirmedCoinSpecsSnapshot;
  deadline: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  agencyName: string;
  notes: string;
}

interface QuoteStore {
  activeQuoteId: string;
  quotes: Record<string, QuoteDraft>;
  draft: QuoteDraft;
  updateDraft: (fields: Partial<QuoteDraft>) => void;
  updateQuoteById: (quoteId: string, fields: Partial<QuoteDraft>) => void;
  startNewQuote: (initialFields?: Partial<QuoteDraft>) => string;
  selectQuote: (quoteId: string) => void;
  markQuoteSubmitted: () => void;
  resetDraft: () => void;
}

function createQuoteId(): string {
  const randomPart = Math.random().toString(36).slice(2, 6).toUpperCase();
  const timePart = Date.now().toString().slice(-4);
  return `FC-${timePart}-${randomPart}`;
}

function createEmptyDraft(id = createQuoteId(), overrides?: Partial<QuoteDraft>): QuoteDraft {
  const now = new Date().toISOString();
  return {
    id,
    createdAt: now,
    updatedAt: now,
    submitted: false,
    categorySlug: 'challenge-coin',
    shape: 'round',
    customShapeDescription: '',
    size: '1.75',
    quantity: 100,
    finishId: 'antique-brass',
    relief: '3d',
    edgeStyle: 'rope',
    addons: [],
    enamelColors: [],
    coinText: '',
    designNotes: '',
    artworkStatus: 'design-service',
    artworkUploaded: false,
    artworkFileName: undefined,
    referenceArtworkDataUrl: undefined,
    aiPrompt: undefined,
    aiGeneratedImageUrl: undefined,
    aiFrontImageUrl: undefined,
    aiBackImageUrl: undefined,
    aiAssetId: undefined,
    aiFrontAssetId: undefined,
    aiBackAssetId: undefined,
    aiFrontPrompt: undefined,
    aiBackPrompt: undefined,
    aiError: undefined,
    aiBackError: undefined,
    aiDesignSide: 'front',
    aiStatus: 'idle',
    aiGenerationCount: 0,
    generatedSpecKey: undefined,
    specsModifiedAfterPreview: false,
    confirmedSpecs: undefined,
    deadline: 'Standard (14 Days)',
    contactName: '',
    contactEmail: '',
    contactPhone: '',
    agencyName: '',
    notes: '',
    ...overrides,
  };
}

const safeLocalStorage: StateStorage = {
  getItem: (name) => {
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      window.localStorage.setItem(name, value);
    } catch {
      // Handle localStorage quota limit gracefully without crashing quote flow
      try {
        const parsed = JSON.parse(value);
        if (parsed?.state?.quotes) {
          const quotes = parsed.state.quotes as Record<string, QuoteDraft>;
          for (const key of Object.keys(quotes)) {
            if (key !== parsed.state.activeQuoteId && quotes[key]) {
              quotes[key] = { ...quotes[key], referenceArtworkDataUrl: undefined };
            }
          }
          try {
            window.localStorage.setItem(name, JSON.stringify(parsed));
            return;
          } catch {
            // Prune heavy base64 images on older inactive quotes while keeping active quote front/back images
            const otherKeys = Object.keys(quotes)
              .filter((key) => key !== parsed.state.activeQuoteId)
              .sort((a, b) =>
                (quotes[a]?.updatedAt || '').localeCompare(quotes[b]?.updatedAt || '')
              );
            for (const key of otherKeys) {
              quotes[key] = {
                ...quotes[key],
                aiGeneratedImageUrl: undefined,
                aiFrontImageUrl: undefined,
                aiBackImageUrl: undefined,
                aiStatus: 'idle',
              };
              try {
                window.localStorage.setItem(name, JSON.stringify(parsed));
                return;
              } catch {
                // Continue pruning older inactive quotes
              }
            }
          }
        }
      } catch {
        // Ignore storage failure
      }
    }
  },
  removeItem: (name) => {
    try {
      window.localStorage.removeItem(name);
    } catch {
      // Ignore
    }
  },
};

function normalizeSizeVal(val?: string): string {
  return String(val || '')
    .replace(/"+$/, '')
    .trim();
}

function sameSortedArray(a?: string[], b?: string[]): boolean {
  const left = [...(a || [])].sort();
  const right = [...(b || [])].sort();
  if (left.length !== right.length) return false;
  return left.every((v, idx) => v === right[idx]);
}

function didCoinSpecsChange(current: QuoteDraft, fields: Partial<QuoteDraft>): boolean {
  if ('categorySlug' in fields && fields.categorySlug !== current.categorySlug) return true;
  if ('shape' in fields && fields.shape !== current.shape) return true;
  if (
    'customShapeDescription' in fields &&
    (fields.customShapeDescription || '').trim() !== (current.customShapeDescription || '').trim()
  ) {
    return true;
  }
  if ('size' in fields && normalizeSizeVal(fields.size) !== normalizeSizeVal(current.size)) {
    return true;
  }
  if ('finishId' in fields && fields.finishId !== current.finishId) return true;
  if ('relief' in fields && fields.relief !== current.relief) return true;
  if ('edgeStyle' in fields && fields.edgeStyle !== current.edgeStyle) return true;
  if ('addons' in fields && !sameSortedArray(fields.addons, current.addons)) return true;
  if ('enamelColors' in fields && !sameSortedArray(fields.enamelColors, current.enamelColors)) {
    return true;
  }
  if ('coinText' in fields && (fields.coinText || '') !== (current.coinText || '')) return true;
  if ('designNotes' in fields && (fields.designNotes || '') !== (current.designNotes || '')) {
    return true;
  }
  if ('artworkStatus' in fields && fields.artworkStatus !== current.artworkStatus) return true;
  if ('artworkFileName' in fields && fields.artworkFileName !== current.artworkFileName) {
    return true;
  }
  if (
    'referenceArtworkDataUrl' in fields &&
    fields.referenceArtworkDataUrl !== current.referenceArtworkDataUrl
  ) {
    return true;
  }
  return false;
}

const firstDraft = createEmptyDraft();

export const useQuoteStore = create<QuoteStore>()(
  persist(
    (set, get) => ({
      activeQuoteId: firstDraft.id,
      quotes: { [firstDraft.id]: firstDraft },
      draft: firstDraft,

      updateDraft: (fields) =>
        set((state) => {
          const activeId = state.activeQuoteId;
          const current = state.quotes[activeId] || state.draft;
          const normalizedFields: Partial<QuoteDraft> =
            'size' in fields ? { ...fields, size: normalizeSizeVal(fields.size) || '1.75' } : fields;

          const shouldResetStalePreview =
            didCoinSpecsChange(current, normalizedFields) &&
            (current.aiStatus === 'ready' ||
              current.aiStatus === 'error' ||
              current.aiStatus === 'generating');

          const updated: QuoteDraft = {
            ...current,
            ...normalizedFields,
            ...(shouldResetStalePreview
              ? {
                  aiStatus: 'idle' as AiDesignStatus,
                  aiGeneratedImageUrl: undefined,
                  aiFrontImageUrl: undefined,
                  aiBackImageUrl: undefined,
                  aiAssetId: undefined,
                  aiFrontAssetId: undefined,
                  aiBackAssetId: undefined,
                  aiPrompt: undefined,
                  aiFrontPrompt: undefined,
                  aiBackPrompt: undefined,
                  aiError: undefined,
                  aiBackError: undefined,
                  generatedSpecKey: undefined,
                  confirmedSpecs: undefined,
                  specsModifiedAfterPreview: current.aiStatus === 'ready',
                }
              : {}),
            id: activeId,
            updatedAt: new Date().toISOString(),
          };
          return {
            draft: updated,
            quotes: {
              ...state.quotes,
              [activeId]: updated,
            },
          };
        }),

      updateQuoteById: (quoteId, fields) =>
        set((state) => {
          const existing = state.quotes[quoteId];
          if (!existing) return state;
          const updated: QuoteDraft = {
            ...existing,
            ...fields,
            id: quoteId,
            updatedAt: new Date().toISOString(),
          };
          return {
            draft: state.activeQuoteId === quoteId ? updated : state.draft,
            quotes: {
              ...state.quotes,
              [quoteId]: updated,
            },
          };
        }),

      startNewQuote: (initialFields) => {
        const newId = createQuoteId();
        const freshDraft = createEmptyDraft(newId, initialFields);
        set((state) => ({
          activeQuoteId: newId,
          draft: freshDraft,
          quotes: {
            ...state.quotes,
            [newId]: freshDraft,
          },
        }));
        return newId;
      },

      selectQuote: (quoteId) => {
        const state = get();
        const target = state.quotes[quoteId];
        if (!target) return;
        // Restore without triggering generation; reset stale 'generating' lock if interrupted
        const hasSavedImage = Boolean(
          target.aiFrontImageUrl || target.aiBackImageUrl || target.aiGeneratedImageUrl
        );
        const restored: QuoteDraft =
          target.aiStatus === 'generating'
            ? {
                ...target,
                aiStatus: hasSavedImage ? 'ready' : 'idle',
              }
            : target;
        set({
          activeQuoteId: quoteId,
          draft: restored,
          quotes: {
            ...state.quotes,
            [quoteId]: restored,
          },
        });
      },

      markQuoteSubmitted: () =>
        set((state) => {
          const activeId = state.activeQuoteId;
          const current = state.quotes[activeId] || state.draft;
          const updated: QuoteDraft = {
            ...current,
            submitted: true,
            updatedAt: new Date().toISOString(),
          };
          return {
            draft: updated,
            quotes: {
              ...state.quotes,
              [activeId]: updated,
            },
          };
        }),

      resetDraft: () => {
        get().startNewQuote();
      },
    }),
    {
      name: 'frontline-quote-store-v1',
      storage: createJSONStorage(() => safeLocalStorage),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        const active = state.quotes?.[state.activeQuoteId];
        if (active) {
          // Recover cleanly if page reloaded mid-request
          if (active.aiStatus === 'generating') {
            const hasSavedImage = Boolean(
              active.aiFrontImageUrl || active.aiBackImageUrl || active.aiGeneratedImageUrl
            );
            active.aiStatus = hasSavedImage ? 'ready' : 'idle';
          }
          state.draft = active;
        }
      },
    }
  )
);
