import { create } from 'zustand';

export type CoinShape = 'round' | 'shield' | 'star' | 'dog-tag' | 'custom';
export type AiDesignStatus = 'idle' | 'generating' | 'ready' | 'error' | 'skipped';

export interface QuoteDraft {
  categorySlug: string;
  shape: CoinShape;
  size: string;
  quantity: number;
  finishId: string;
  artworkUploaded: boolean;
  artworkFileName?: string;
  aiPrompt?: string;
  aiGeneratedImageUrl?: string;
  aiDesignSide?: 'front' | 'back';
  aiStatus?: AiDesignStatus;
  generatedSpecKey?: string;
  deadline: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  agencyName: string;
  notes: string;
}

interface QuoteStore {
  draft: QuoteDraft;
  updateDraft: (fields: Partial<QuoteDraft>) => void;
  resetDraft: () => void;
}

const initialDraft: QuoteDraft = {
  categorySlug: 'challenge-coins',
  shape: 'round',
  size: '1.75"',
  quantity: 100,
  finishId: 'ant-gold',
  artworkUploaded: false,
  aiDesignSide: 'front',
  aiStatus: 'idle',
  deadline: 'Standard (14 Days)',
  contactName: 'Lt. Marcus Vance',
  contactEmail: 'm.vance@mpd.gov',
  contactPhone: '(443) 324-3900',
  agencyName: 'Metropolitan Police Dept',
  notes: '',
};

export const useQuoteStore = create<QuoteStore>((set) => ({
  draft: initialDraft,
  updateDraft: (fields) =>
    set((state) => ({ draft: { ...state.draft, ...fields } })),
  resetDraft: () => set({ draft: initialDraft }),
}));
