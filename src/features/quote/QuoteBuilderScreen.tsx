import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Shield,
  UploadCloud,
  Check,
  CheckCircle2,
  Layers,
  Award,
  CircleDot,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { Segmented } from '../../components/ui/Segmented';
import { Chip } from '../../components/ui/Chip';
import {
  AiCoinPreviewCard,
  AiCoinSpecs,
  ValidationIssue,
  isSupportedStaticImageUrl,
} from '../../components/domain/AiCoinPreviewCard';
import {
  AiDesignStatus,
  CoinShape,
  ConfirmedCoinSpecsSnapshot,
  useQuoteStore,
} from '../../store/useQuoteStore';

// ---------------------------------------------------------------------------
// DATA OPTIONS
// ---------------------------------------------------------------------------

interface ProductOption {
  id: string;
  name: string;
  headline: string;
  tag?: string;
  icon: React.ElementType;
}

const productOptions: ProductOption[] = [
  {
    id: 'challenge-coin',
    name: 'Challenge Coins',
    headline: '2D & 3D minted coins with custom edges & plating',
    tag: 'MOST POPULAR',
    icon: Shield,
  },
  {
    id: 'lapel-pin',
    name: 'Lapel Pins',
    headline: 'Hard or soft enamel pins with clutch backing',
    icon: Award,
  },
  {
    id: 'badge',
    name: 'Duty Badges',
    headline: 'Solid metal shields, stars & miniature replicas',
    icon: Shield,
  },
  {
    id: 'medal',
    name: 'Medals & Ribbons',
    headline: 'Commemorative service medals with neck drape',
    icon: Award,
  },
  {
    id: 'bottle-opener',
    name: 'Bottle Openers',
    headline: 'Heavyweight tactical coins with cutout opener',
    icon: CircleDot,
  },
  {
    id: 'vehicle-badge',
    name: 'Vehicle Badges',
    headline: 'Heavy metal automotive emblems with 3M adhesive',
    icon: Layers,
  },
];

interface DiameterOption {
  value: string;
  size: string;
  caption: string;
}

const diameterOptions: DiameterOption[] = [
  { value: '1.50', size: '1.50 in', caption: 'Compact' },
  { value: '1.75', size: '1.75 in', caption: 'Standard' },
  { value: '2.00', size: '2.00 in', caption: 'Heavyweight' },
  { value: '2.25', size: '2.25 in', caption: 'Large' },
];

const customShapeSizeOptions: DiameterOption[] = [
  { value: '2.50', size: '2.50 in', caption: 'Oversized' },
  { value: '3.00', size: '3.00 in', caption: 'Display' },
];

interface ShapeOption {
  value: CoinShape;
  label: string;
  caption: string;
  extraCost: number;
}

const shapeOptions: ShapeOption[] = [
  { value: 'round', label: 'Round', caption: 'Standard', extraCost: 0 },
  { value: 'shield', label: 'Police Shield', caption: '+$0.50 / pc', extraCost: 0.5 },
  { value: 'star', label: 'Sheriff Star', caption: '+$0.65 / pc', extraCost: 0.65 },
  { value: 'dog-tag', label: 'Dog Tag', caption: '+$0.35 / pc', extraCost: 0.35 },
  { value: 'custom', label: 'Custom Cutout', caption: '+$0.85 / pc', extraCost: 0.85 },
];

const ShapeOutlineSvg: React.FC<{ shape: CoinShape; className?: string }> = ({
  shape,
  className = 'w-[28px] h-[28px]',
}) => {
  switch (shape) {
    case 'round':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="12" stroke="currentColor" strokeWidth="2" />
          <circle cx="16" cy="16" r="8.5" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2" />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M16 3.5L26.5 7.2V14.8C26.5 21.4 22.1 26.7 16 28.8C9.9 26.7 5.5 21.4 5.5 14.8V7.2L16 3.5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'star':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M16 3.5L19.6 11.1L28 12.2L21.9 18L23.4 26.3L16 22.3L8.6 26.3L10.1 18L4 12.2L12.4 11.1L16 3.5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'dog-tag':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="9" y="3.5" width="14" height="25" rx="4.5" stroke="currentColor" strokeWidth="2" />
          <circle cx="16" cy="7.5" r="1.5" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case 'custom':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M16 3.5L20 6.5L25 5.5L26 10.5L29 14L26.5 18.5L27.5 23.5L22.5 25L19 28.5L14 26.5L9.5 28.5L7.5 24L3.5 21.5L5.5 16.5L3.5 11.5L7.5 8.5L10.5 4.5L16 3.5Z"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
};

const quantityOptions = [
  { value: 50, label: '50' },
  { value: 100, label: '100' },
  { value: 250, label: '250' },
  { value: 500, label: '500+' },
];

const finishOptions = [
  { value: 'antique-brass', label: 'Antique brass' },
  { value: 'polished-gold', label: 'Polished gold' },
  { value: 'antique-silver', label: 'Antique silver' },
  { value: 'dual-plated', label: 'Dual plated' },
];

const artworkOptions = [
  {
    id: 'upload',
    title: 'I have artwork / logo',
    desc: 'Upload vectors, badge sketches, or crest photos',
  },
  {
    id: 'design-service',
    title: 'Design it for me (Free)',
    desc: 'Our in-house artists design from scratch with unlimited revisions',
  },
  {
    id: 'reorder',
    title: 'Reorder previous design',
    desc: 'Use existing mold dies already on file in your account',
  },
];

const edgeOptions = [
  { value: 'rope', label: 'Rope edge' },
  { value: 'flat', label: 'Standard flat edge' },
  { value: 'diamond', label: 'Diamond cross-cut' },
  { value: 'reeded', label: 'Reeded edge' },
];

const addonOptions = [
  { id: 'numbering', label: 'Sequential serial numbering (e.g. 001/100)' },
  { id: 'epoxy', label: 'Epoxy protective dome coating' },
  { id: 'glow', label: 'Glow-in-the-dark enamel accents' },
  { id: 'edge-text', label: 'Laser engraved edge lettering' },
];

const enamelColorPresets = [
  'Tactical Black',
  'Thin Blue Line',
  'Crimson Red',
  'Olive Drab',
  'Navy Blue',
  'White',
  'Gold',
];

// ---------------------------------------------------------------------------
// COMPONENT
// ---------------------------------------------------------------------------

function resolveCoinGenerationEndpoint(): string {
  const fullEndpoint = String(import.meta.env.VITE_AI_COIN_ENDPOINT || '').trim();
  if (fullEndpoint) {
    return fullEndpoint;
  }
  const baseUrl = String(import.meta.env.VITE_API_BASE_URL || '').trim();
  if (baseUrl) {
    return `${baseUrl.replace(/\/+$/, '')}/api/generate-coin`;
  }
  return '/api/generate-coin';
}

interface QuoteBuilderScreenProps {
  webMode?: boolean;
}

export const QuoteBuilderScreen: React.FC<QuoteBuilderScreenProps> = ({ webMode = false }) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const quoteRootRef = useRef<HTMLDivElement | null>(null);

  const scrollQuoteToTop = useCallback(() => {
    const mainEl = quoteRootRef.current?.closest('main');
    if (mainEl) {
      mainEl.scrollTop = 0;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Quote store (quote-scoped persistent state across quotes & previews)
  const {
    activeQuoteId,
    quotes,
    draft,
    updateDraft,
    updateQuoteById,
    startNewQuote,
    selectQuote,
    markQuoteSubmitted,
  } = useQuoteStore();

  const initializedRouteRef = useRef(false);

  // Initial step: Respect URL step/product on entry
  const initialStep = searchParams.get('step')
    ? parseInt(searchParams.get('step')!, 10)
    : searchParams.get('product')
    ? 2
    : 1;

  const [step, setStep] = useState<number>(initialStep >= 1 && initialStep <= 4 ? initialStep : 1);
  const [selectedProduct, setSelectedProduct] = useState<string>(draft.categorySlug || 'challenge-coin');

  // Step 2 selections
  const [selectedShape, setSelectedShape] = useState<CoinShape>(draft.shape || 'round');
  const [customShapeDescription, setCustomShapeDescription] = useState(
    draft.customShapeDescription || ''
  );
  const [selectedDiameter, setSelectedDiameter] = useState(
    (draft.size || '1.75').replace(/"+$/, '') || '1.75'
  );
  const [selectedQuantity, setSelectedQuantity] = useState(draft.quantity || 100);
  const [quantityInput, setQuantityInput] = useState(String(draft.quantity || 100));
  const [selectedFinish, setSelectedFinish] = useState(draft.finishId || 'antique-brass');

  const activeSizeOptions =
    selectedShape !== 'round'
      ? [...diameterOptions, ...customShapeSizeOptions]
      : diameterOptions;

  const handleSelectProduct = (productId: string) => {
    setSelectedProduct(productId);
    updateDraft({ categorySlug: productId });
  };

  const handleSelectShape = (shape: CoinShape) => {
    setSelectedShape(shape);
    const nextDiameter =
      shape === 'round' && (selectedDiameter === '2.50' || selectedDiameter === '3.00')
        ? '1.75'
        : selectedDiameter;
    if (nextDiameter !== selectedDiameter) {
      setSelectedDiameter(nextDiameter);
    }
    updateDraft({ shape, size: nextDiameter || '1.75' });
  };

  const handleCustomShapeChange = (val: string) => {
    setCustomShapeDescription(val);
    updateDraft({ customShapeDescription: val });
  };

  const handleSelectFinish = (val: string) => {
    setSelectedFinish(val);
    updateDraft({ finishId: val });
  };

  const handleSelectDiameter = (val: string) => {
    setSelectedDiameter(val);
    updateDraft({ size: val });
  };

  const handleManualDiameterChange = (raw: string) => {
    // Allow digits and at most one decimal point
    const sanitized = raw.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
    setSelectedDiameter(sanitized);
    const parsed = parseFloat(sanitized);
    if (!isNaN(parsed) && parsed > 0) {
      updateDraft({ size: sanitized });
    }
  };

  const handleManualDiameterBlur = () => {
    const parsed = parseFloat(selectedDiameter);
    if (isNaN(parsed) || parsed <= 0) {
      setSelectedDiameter('1.75');
      updateDraft({ size: '1.75' });
    }
  };

  const handleSelectQuantityPreset = (qty: number) => {
    setSelectedQuantity(qty);
    setQuantityInput(String(qty));
    updateDraft({ quantity: qty });
  };

  const handleManualQuantityChange = (raw: string) => {
    const digitsOnly = raw.replace(/[^0-9]/g, '');
    setQuantityInput(digitsOnly);
    const parsed = parseInt(digitsOnly, 10);
    if (!isNaN(parsed) && parsed > 0) {
      setSelectedQuantity(parsed);
      updateDraft({ quantity: parsed });
    }
  };

  const handleManualQuantityBlur = () => {
    const parsed = parseInt(quantityInput, 10);
    if (isNaN(parsed) || parsed < 1) {
      setQuantityInput(String(selectedQuantity));
    } else {
      setQuantityInput(String(parsed));
      setSelectedQuantity(parsed);
      updateDraft({ quantity: parsed });
    }
  };

  // Step 3 selections
  const [artworkStatus, setArtworkStatus] = useState(draft.artworkStatus || 'design-service');
  const [relief, setRelief] = useState<'2d' | '3d'>(draft.relief || '3d');
  const [edgeStyle, setEdgeStyle] = useState(draft.edgeStyle || 'rope');
  const [selectedAddons, setSelectedAddons] = useState<string[]>(draft.addons || []);
  const [enamelColors, setEnamelColors] = useState<string[]>(draft.enamelColors || []);
  const [customColorInput, setCustomColorInput] = useState('');
  const [coinText, setCoinText] = useState(draft.coinText || '');
  const [designNotes, setDesignNotes] = useState(draft.designNotes || '');
  const [uploadedFileName, setUploadedFileName] = useState<string | undefined>(draft.artworkFileName);
  const [referenceArtworkDataUrl, setReferenceArtworkDataUrl] = useState<string | undefined>(
    draft.referenceArtworkDataUrl
  );
  const [uploadError, setUploadError] = useState<string | undefined>(undefined);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Step 4 form (contact & delivery)
  const [unitName, setUnitName] = useState(draft.agencyName || '');
  const [contactName, setContactName] = useState(draft.contactName || '');
  const [email, setEmail] = useState(draft.contactEmail || '');
  const [phone, setPhone] = useState(draft.contactPhone || '');
  const [deadline, setDeadline] = useState(draft.deadline || 'Standard (14 Days)');
  const [notes, setNotes] = useState(draft.notes || '');
  const [isSubmitted, setIsSubmitted] = useState(Boolean(draft.submitted));

  // Step 4 AI Coin Preview state (persisted per quote ID in useQuoteStore)
  const [aiSide, setAiSide] = useState<'front' | 'back'>(draft.aiDesignSide || 'front');
  const [localAiError, setLocalAiError] = useState<string | undefined>(undefined);
  const [isBackGenerating, setIsBackGenerating] = useState(false);
  const aiStatus: AiDesignStatus = draft.aiStatus || 'idle';
  const aiError = draft.aiError || localAiError;
  const aiFrontImageUrl = draft.aiFrontImageUrl || draft.aiGeneratedImageUrl;
  const aiBackImageUrl = draft.aiBackImageUrl;
  const aiImageUrl = aiFrontImageUrl;
  const aiFrontAssetId = draft.aiFrontAssetId || draft.aiAssetId;
  const aiBackAssetId = draft.aiBackAssetId;
  const aiFrontPromptUsed = draft.aiFrontPrompt || draft.aiPrompt;
  const aiBackPromptUsed = draft.aiBackPrompt;
  const aiBackError = draft.aiBackError;
  const specsModifiedAfterPreview = Boolean(draft.specsModifiedAfterPreview);
  const aiAssetId = draft.aiAssetId;
  const aiPromptUsed = draft.aiPrompt;
  const aiGenCount = draft.aiGenerationCount || 0;
  const generatedSpecKey = draft.generatedSpecKey || '';
  const confirmedSpecsSnapshot: AiCoinSpecs | null = draft.confirmedSpecs
    ? {
        ...draft.confirmedSpecs,
        referenceArtworkDataUrl: draft.referenceArtworkDataUrl,
      }
    : null;
  const inFlightQuoteRef = useRef<Record<string, boolean>>({});
  const requestSeqByQuoteRef = useRef<Record<string, number>>({});

  // Restore local form controls cleanly whenever activeQuoteId changes (never auto-generates AI)
  useEffect(() => {
    const current = useQuoteStore.getState().draft;
    setSelectedProduct(current.categorySlug || 'challenge-coin');
    setSelectedShape(current.shape || 'round');
    setCustomShapeDescription(current.customShapeDescription || '');
    setSelectedDiameter((current.size || '1.75').replace(/"+$/, '') || '1.75');
    setSelectedQuantity(current.quantity || 100);
    setQuantityInput(String(current.quantity || 100));
    setSelectedFinish(current.finishId || 'antique-brass');
    setArtworkStatus(current.artworkStatus || 'design-service');
    setRelief(current.relief || '3d');
    setEdgeStyle(current.edgeStyle || 'rope');
    setSelectedAddons(current.addons || []);
    setEnamelColors(current.enamelColors || []);
    setCoinText(current.coinText || '');
    setDesignNotes(current.designNotes || '');
    setUploadedFileName(current.artworkFileName);
    setReferenceArtworkDataUrl(current.referenceArtworkDataUrl);
    setUnitName(current.agencyName || '');
    setContactName(current.contactName || '');
    setEmail(current.contactEmail || '');
    setPhone(current.contactPhone || '');
    setDeadline(current.deadline || 'Standard (14 Days)');
    setNotes(current.notes || '');
    setIsSubmitted(Boolean(current.submitted));
    setAiSide(current.aiDesignSide || 'front');
    setLocalAiError(undefined);
    setIsBackGenerating(false);
  }, [activeQuoteId]);

  // Handle explicit ?quoteId=..., ?new=1, or ?product=... entry params once without wiping active quote artwork
  useEffect(() => {
    if (initializedRouteRef.current) return;
    initializedRouteRef.current = true;

    const quoteIdParam = searchParams.get('quoteId');
    const isNewParam = searchParams.get('new') === '1';
    const productParam = searchParams.get('product');
    const store = useQuoteStore.getState();

    if (quoteIdParam && store.quotes[quoteIdParam]) {
      store.selectQuote(quoteIdParam);
      return;
    }

    if (isNewParam) {
      store.startNewQuote(productParam ? { categorySlug: productParam } : undefined);
      setStep(productParam ? 2 : 1);
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('new');
      setSearchParams(nextParams, { replace: true });
      return;
    }

    if (productParam) {
      if (store.draft.submitted) {
        store.startNewQuote({ categorySlug: productParam });
      } else {
        setSelectedProduct(productParam);
        store.updateDraft({ categorySlug: productParam });
      }
    }
  }, [searchParams, setSearchParams]);

  // Dynamic names & calculations
  const currentProduct = productOptions.find((p) => p.id === selectedProduct) || productOptions[0];
  const currentShape = shapeOptions.find((s) => s.value === selectedShape) || shapeOptions[0];
  const currentFinishLabel = finishOptions.find((f) => f.value === selectedFinish)?.label || selectedFinish;
  const currentEdgeLabel = edgeOptions.find((e) => e.value === edgeStyle)?.label || edgeStyle;

  const displayDiameter = selectedDiameter.trim() || '1.75';
  const numericDiameter = parseFloat(displayDiameter) || 1.75;
  const effectiveQuantity = Math.max(1, selectedQuantity);

  const handleToggleColor = (color: string) => {
    setEnamelColors((prev) => {
      const next = prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color];
      updateDraft({ enamelColors: next });
      return next;
    });
  };

  const handleAddCustomColor = () => {
    const trimmed = customColorInput.trim();
    if (!trimmed) return;
    if (!enamelColors.includes(trimmed)) {
      const next = [...enamelColors, trimmed];
      setEnamelColors(next);
      updateDraft({ enamelColors: next });
    }
    setCustomColorInput('');
  };

  const handleReferenceFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setUploadError(undefined);
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setUploadError(
        'Only static PNG, JPEG, or WebP images can be uploaded as visual reference for AI.'
      );
      e.target.value = '';
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setUploadError('Reference image must be 4MB or smaller.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : undefined;
      if (result && isSupportedStaticImageUrl(result)) {
        setUploadedFileName(file.name);
        setReferenceArtworkDataUrl(result);
        updateDraft({
          artworkUploaded: true,
          artworkFileName: file.name,
          referenceArtworkDataUrl: result,
        });
      } else {
        setUploadError('Could not read a valid static image from the selected file.');
      }
    };
    reader.onerror = () => setUploadError('Failed to read the selected file.');
    reader.readAsDataURL(file);
  };

  const handleRemoveReferenceFile = () => {
    setUploadedFileName(undefined);
    setReferenceArtworkDataUrl(undefined);
    setUploadError(undefined);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    updateDraft({
      artworkUploaded: false,
      artworkFileName: undefined,
      referenceArtworkDataUrl: undefined,
    });
  };

  const specKey = [
    selectedProduct,
    selectedShape,
    customShapeDescription.trim(),
    displayDiameter,
    selectedFinish,
    relief,
    edgeStyle,
    selectedAddons.slice().sort().join(','),
    enamelColors.slice().sort().join(','),
    coinText,
    designNotes,
    artworkStatus,
    uploadedFileName || '',
    referenceArtworkDataUrl ? referenceArtworkDataUrl.length : 0,
  ].join('|');

  const aiSpecs: AiCoinSpecs = {
    productId: selectedProduct,
    productName: currentProduct.name,
    shape: selectedShape,
    shapeLabel: currentShape.label,
    customShapeDescription: selectedShape === 'custom' ? customShapeDescription : undefined,
    size: displayDiameter,
    finish: selectedFinish,
    finishLabel: currentFinishLabel,
    relief,
    edgeStyle,
    edgeLabel: currentEdgeLabel,
    addons: selectedAddons,
    enamelColors,
    coinText,
    designNotes,
    artworkStatus,
    referenceFileName: artworkStatus === 'upload' ? uploadedFileName : undefined,
    referenceArtworkDataUrl: artworkStatus === 'upload' ? referenceArtworkDataUrl : undefined,
    side: aiSide,
  };

  const validationIssues: ValidationIssue[] = [];
  if (relief === '3d' && selectedAddons.includes('epoxy')) {
    validationIssues.push({
      id: 'epoxy-3d-conflict',
      message:
        'Epoxy protective dome requires flat 2D relief and conflicts with 3D Sculpted relief.',
      actions: [
        {
          label: 'Switch to 2D Classic',
          onClick: () => {
            setRelief('2d');
            updateDraft({ relief: '2d' });
          },
        },
        {
          label: 'Remove Epoxy Dome',
          onClick: () => {
            const next = selectedAddons.filter((a) => a !== 'epoxy');
            setSelectedAddons(next);
            updateDraft({ addons: next });
          },
        },
      ],
    });
  }
  if (selectedProduct === 'bottle-opener' && numericDiameter < 1.75) {
    validationIssues.push({
      id: 'opener-min-size',
      message: 'Bottle Opener coins require at least 1.75 in diameter for cutout strength.',
      actions: [
        {
          label: 'Set Size to 1.75 in',
          onClick: () => handleSelectDiameter('1.75'),
        },
      ],
    });
  }
  if (selectedShape === 'custom' && !customShapeDescription.trim()) {
    validationIssues.push({
      id: 'custom-shape-missing',
      message: 'Custom Cutout is selected without describing the custom outline shape.',
      actions: [
        {
          label: 'Enter Shape in Step 2',
          onClick: () => setStep(2),
        },
      ],
    });
  }
  if (
    artworkStatus === 'upload' &&
    !referenceArtworkDataUrl &&
    !coinText.trim() &&
    !designNotes.trim()
  ) {
    validationIssues.push({
      id: 'upload-missing',
      message:
        '"I have artwork / logo" is selected without an uploaded PNG/JPG/WEBP reference or design notes.',
      actions: [
        {
          label: 'Upload or Describe in Step 3',
          onClick: () => setStep(3),
        },
        {
          label: 'Switch to Free Design Service',
          onClick: () => {
            setArtworkStatus('design-service');
            updateDraft({ artworkStatus: 'design-service' });
          },
        },
      ],
    });
  }

  const requestCoinSide = useCallback(async (endpoint: string, sideSpecs: AiCoinSpecs) => {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sideSpecs),
    });

    const rawBody = await response.text().catch(() => '');
    let data: {
      imageUrl?: string;
      prompt?: string;
      error?: string;
    } = {};
    if (rawBody) {
      try {
        data = JSON.parse(rawBody);
      } catch {
        data = {};
      }
    }

    if (!response.ok) {
      let message = data.error || `Generation endpoint returned ${response.status}`;
      if (response.status === 405 && !data.error) {
        message =
          `Generation endpoint returned 405 (Method Not Allowed) for POST ${endpoint}. ` +
          'The live host routed this POST request to a static asset/SPA route instead of the /api/generate-coin server handler. ' +
          'Deploy the /api/generate-coin API route or set VITE_API_BASE_URL / VITE_AI_COIN_ENDPOINT to your backend API.';
      }
      const err = new Error(message) as Error & {
        prompt?: string;
      };
      err.prompt = data.prompt;
      throw err;
    }
    if (!data.imageUrl || !isSupportedStaticImageUrl(data.imageUrl)) {
      const err = new Error(
        'Returned asset is not a supported static raster image (PNG, JPEG, or WebP).'
      ) as Error & { prompt?: string };
      err.prompt = data.prompt;
      throw err;
    }

    return {
      imageUrl: data.imageUrl,
      prompt: data.prompt,
    };
  }, []);

  const triggerAiGeneration = useCallback(
    async (tweakNote?: string, mode: 'new' | 'regenerate' | 'retry' = 'new') => {
      if (validationIssues.length > 0) return;

      const storeState = useQuoteStore.getState();
      const targetQuoteId = storeState.activeQuoteId;
      const targetDraft = storeState.quotes[targetQuoteId] || storeState.draft;

      // Synchronous duplicate-request lock per quote ID (cleared automatically if spec edit reset status to 'idle')
      if (inFlightQuoteRef.current[targetQuoteId] && targetDraft.aiStatus === 'generating') return;

      // Enforce explicit lifecycle rules:
      // - 'new' only starts when idle or skipped
      // - 'retry' only allowed after an error
      // - 'regenerate' only allowed when ready and within generation quota
      if (mode === 'new' && (targetDraft.aiStatus === 'ready' || targetDraft.aiStatus === 'generating')) {
        return;
      }
      if (mode === 'retry' && targetDraft.aiStatus !== 'error') {
        return;
      }
      if (
        mode === 'regenerate' &&
        (targetDraft.aiStatus !== 'ready' || (targetDraft.aiGenerationCount || 0) >= 5)
      ) {
        return;
      }

      inFlightQuoteRef.current[targetQuoteId] = true;
      const nextRequestSeq = (requestSeqByQuoteRef.current[targetQuoteId] || 0) + 1;
      requestSeqByQuoteRef.current[targetQuoteId] = nextRequestSeq;

      const activeSide = aiSide;
      const baseSpecs: AiCoinSpecs = {
        productId: selectedProduct,
        productName: currentProduct.name,
        shape: selectedShape,
        shapeLabel: currentShape.label,
        customShapeDescription: selectedShape === 'custom' ? customShapeDescription : undefined,
        size: displayDiameter,
        finish: selectedFinish,
        finishLabel: currentFinishLabel,
        relief,
        edgeStyle,
        edgeLabel: currentEdgeLabel,
        addons: selectedAddons,
        enamelColors,
        coinText,
        designNotes,
        artworkStatus,
        referenceFileName: artworkStatus === 'upload' ? uploadedFileName : undefined,
        referenceArtworkDataUrl: artworkStatus === 'upload' ? referenceArtworkDataUrl : undefined,
        side: activeSide,
        tweakNote,
      };

      const persistedSpecsSnapshot: ConfirmedCoinSpecsSnapshot = {
        productId: baseSpecs.productId,
        productName: baseSpecs.productName,
        shape: baseSpecs.shape,
        shapeLabel: baseSpecs.shapeLabel,
        customShapeDescription: baseSpecs.customShapeDescription,
        size: baseSpecs.size,
        finish: baseSpecs.finish,
        finishLabel: baseSpecs.finishLabel,
        relief: baseSpecs.relief,
        edgeStyle: baseSpecs.edgeStyle,
        edgeLabel: baseSpecs.edgeLabel,
        addons: baseSpecs.addons,
        enamelColors: baseSpecs.enamelColors,
        coinText: baseSpecs.coinText,
        designNotes: baseSpecs.designNotes,
        artworkStatus: baseSpecs.artworkStatus,
        referenceFileName: baseSpecs.referenceFileName,
        side: 'front',
        tweakNote: baseSpecs.tweakNote,
      };

      setLocalAiError(undefined);
      updateQuoteById(targetQuoteId, {
        aiStatus: 'generating',
        aiDesignSide: activeSide,
        aiError: undefined,
        aiBackError: undefined,
        specsModifiedAfterPreview: false,
      });

      const endpoint = resolveCoinGenerationEndpoint();

      try {
        // 1. Generate Front (Obverse) side and persist immediately
        const frontResult = await requestCoinSide(endpoint, {
          ...baseSpecs,
          side: 'front',
        });

        if (requestSeqByQuoteRef.current[targetQuoteId] !== nextRequestSeq) return;

        const latestAfterFront = useQuoteStore.getState().quotes[targetQuoteId] || targetDraft;
        // If user went back and edited coin selections mid-flight, discard superseded response
        if (latestAfterFront.aiStatus !== 'generating') return;

        const nextCount = (latestAfterFront.aiGenerationCount || 0) + 1;
        const frontAssetId = `AST-${targetQuoteId}-${nextCount}-F`;
        const backAssetId = `AST-${targetQuoteId}-${nextCount}-B`;

        // 2. Generate matching Back (Reverse) side from exact same quote specs
        try {
          const backResult = await requestCoinSide(endpoint, {
            ...baseSpecs,
            side: 'back',
          });

          if (requestSeqByQuoteRef.current[targetQuoteId] !== nextRequestSeq) return;
          const latestAfterBack = useQuoteStore.getState().quotes[targetQuoteId];
          if (latestAfterBack && latestAfterBack.aiStatus !== 'generating') return;

          updateQuoteById(targetQuoteId, {
            aiStatus: 'ready',
            aiGeneratedImageUrl: frontResult.imageUrl,
            aiFrontImageUrl: frontResult.imageUrl,
            aiBackImageUrl: backResult.imageUrl,
            aiAssetId: frontAssetId,
            aiFrontAssetId: frontAssetId,
            aiBackAssetId: backAssetId,
            aiPrompt: frontResult.prompt,
            aiFrontPrompt: frontResult.prompt,
            aiBackPrompt: backResult.prompt,
            aiError: undefined,
            aiBackError: undefined,
            specsModifiedAfterPreview: false,
            aiGenerationCount: nextCount,
            generatedSpecKey: specKey,
            confirmedSpecs: persistedSpecsSnapshot,
          });
        } catch (backErr) {
          if (requestSeqByQuoteRef.current[targetQuoteId] !== nextRequestSeq) return;
          const latestAfterBackErr = useQuoteStore.getState().quotes[targetQuoteId];
          if (latestAfterBackErr && latestAfterBackErr.aiStatus !== 'generating') return;

          const backMsg =
            backErr instanceof Error ? backErr.message : 'Unable to generate Back preview.';
          // Preserve generated Front image even if Back request failed
          updateQuoteById(targetQuoteId, {
            aiStatus: 'ready',
            aiGeneratedImageUrl: frontResult.imageUrl,
            aiFrontImageUrl: frontResult.imageUrl,
            aiAssetId: frontAssetId,
            aiFrontAssetId: frontAssetId,
            aiPrompt: frontResult.prompt,
            aiFrontPrompt: frontResult.prompt,
            aiError: undefined,
            aiBackError: backMsg,
            specsModifiedAfterPreview: false,
            aiGenerationCount: nextCount,
            generatedSpecKey: specKey,
            confirmedSpecs: persistedSpecsSnapshot,
          });
        }
      } catch (err) {
        if (requestSeqByQuoteRef.current[targetQuoteId] !== nextRequestSeq) return;
        const latestOnErr = useQuoteStore.getState().quotes[targetQuoteId];
        if (latestOnErr && latestOnErr.aiStatus !== 'generating') return;

        const promptFromErr = (err as { prompt?: string })?.prompt;
        const message = err instanceof Error ? err.message : 'Unable to generate AI coin preview.';
        if (useQuoteStore.getState().activeQuoteId === targetQuoteId) {
          setLocalAiError(message);
        }
        updateQuoteById(targetQuoteId, {
          aiStatus: 'error',
          aiError: message,
          specsModifiedAfterPreview: false,
          ...(promptFromErr ? { aiPrompt: promptFromErr } : {}),
        });
      } finally {
        if (requestSeqByQuoteRef.current[targetQuoteId] === nextRequestSeq) {
          inFlightQuoteRef.current[targetQuoteId] = false;
        }
      }
    },
    [
      aiSide,
      artworkStatus,
      coinText,
      currentEdgeLabel,
      currentFinishLabel,
      currentProduct.name,
      currentShape.label,
      customShapeDescription,
      designNotes,
      displayDiameter,
      edgeStyle,
      enamelColors,
      referenceArtworkDataUrl,
      relief,
      requestCoinSide,
      selectedAddons,
      selectedFinish,
      selectedProduct,
      selectedShape,
      specKey,
      updateQuoteById,
      uploadedFileName,
      validationIssues.length,
    ]
  );

  // Explicit single-side recovery when Front is ready and Back is missing or failed; never mutates Front
  const handleRetryBack = useCallback(async () => {
    if (validationIssues.length > 0) return;

    const storeState = useQuoteStore.getState();
    const targetQuoteId = storeState.activeQuoteId;
    const targetDraft = storeState.quotes[targetQuoteId] || storeState.draft;

    if (inFlightQuoteRef.current[targetQuoteId]) return;
    if (targetDraft.aiStatus !== 'ready' || isSupportedStaticImageUrl(targetDraft.aiBackImageUrl)) {
      return;
    }

    inFlightQuoteRef.current[targetQuoteId] = true;
    const nextRequestSeq = (requestSeqByQuoteRef.current[targetQuoteId] || 0) + 1;
    requestSeqByQuoteRef.current[targetQuoteId] = nextRequestSeq;
    setIsBackGenerating(true);
    updateQuoteById(targetQuoteId, { aiBackError: undefined });

    const endpoint = resolveCoinGenerationEndpoint();

    const specsForBack: AiCoinSpecs = {
      ...(targetDraft.confirmedSpecs || {
        productId: selectedProduct,
        productName: currentProduct.name,
        shape: selectedShape,
        shapeLabel: currentShape.label,
        customShapeDescription: selectedShape === 'custom' ? customShapeDescription : undefined,
        size: displayDiameter,
        finish: selectedFinish,
        finishLabel: currentFinishLabel,
        relief,
        edgeStyle,
        edgeLabel: currentEdgeLabel,
        addons: selectedAddons,
        enamelColors,
        coinText,
        designNotes,
        artworkStatus,
        referenceFileName: artworkStatus === 'upload' ? uploadedFileName : undefined,
      }),
      referenceArtworkDataUrl: artworkStatus === 'upload' ? referenceArtworkDataUrl : undefined,
      side: 'back',
    };

    try {
      const backResult = await requestCoinSide(endpoint, specsForBack);
      if (requestSeqByQuoteRef.current[targetQuoteId] !== nextRequestSeq) return;

      const latestDraft = useQuoteStore.getState().quotes[targetQuoteId] || targetDraft;
      const genIndex = Math.max(1, latestDraft.aiGenerationCount || 1);
      updateQuoteById(targetQuoteId, {
        aiBackImageUrl: backResult.imageUrl,
        aiBackAssetId: `AST-${targetQuoteId}-${genIndex}-B`,
        aiBackPrompt: backResult.prompt,
        aiBackError: undefined,
      });
    } catch (err) {
      if (requestSeqByQuoteRef.current[targetQuoteId] !== nextRequestSeq) return;
      const message = err instanceof Error ? err.message : 'Unable to generate Back preview.';
      updateQuoteById(targetQuoteId, { aiBackError: message });
    } finally {
      inFlightQuoteRef.current[targetQuoteId] = false;
      if (useQuoteStore.getState().activeQuoteId === targetQuoteId) {
        setIsBackGenerating(false);
      }
    }
  }, [
    artworkStatus,
    coinText,
    currentEdgeLabel,
    currentFinishLabel,
    currentProduct.name,
    currentShape.label,
    customShapeDescription,
    designNotes,
    displayDiameter,
    edgeStyle,
    enamelColors,
    referenceArtworkDataUrl,
    relief,
    requestCoinSide,
    selectedAddons,
    selectedFinish,
    selectedProduct,
    selectedShape,
    updateQuoteById,
    uploadedFileName,
    validationIssues.length,
  ]);

  const handleSkipAi = () => {
    inFlightQuoteRef.current[activeQuoteId] = false;
    requestSeqByQuoteRef.current[activeQuoteId] =
      (requestSeqByQuoteRef.current[activeQuoteId] || 0) + 1;
    setLocalAiError(undefined);
    updateDraft({
      aiStatus: 'skipped',
      aiError: undefined,
      specsModifiedAfterPreview: false,
    });
  };

  // Switching Front/Back view only toggles the display view for the current saved preview; never triggers AI generation or alters saved specs.
  const handleChangeAiSide = (side: 'front' | 'back') => {
    setAiSide(side);
    updateDraft({ aiDesignSide: side });
  };

  const handleStartFreshQuote = () => {
    startNewQuote();
    setStep(1);
    scrollQuoteToTop();
  };

  const handleSwitchQuote = (quoteId: string) => {
    if (!quoteId || quoteId === activeQuoteId) return;
    selectQuote(quoteId);
  };

  const specsOutdated =
    aiStatus === 'ready' && Boolean(generatedSpecKey) && generatedSpecKey !== specKey;

  const isSubmitBlocked = step === 4 && aiStatus !== 'ready' && aiStatus !== 'skipped';

  const stepName =
    step === 1
      ? 'Product type'
      : step === 2
      ? 'Size and quantity'
      : step === 3
      ? 'Artwork & plating'
      : 'Review & submit';

  const progressPercent = (step / 4) * 100;

  // Calculate pricing
  const baseRate =
    effectiveQuantity < 50
      ? 7.5
      : effectiveQuantity < 100
      ? 6.2
      : effectiveQuantity < 250
      ? 4.85
      : effectiveQuantity < 500
      ? 3.95
      : 3.25;

  const sizeAdd =
    numericDiameter <= 1.75
      ? 0
      : numericDiameter <= 2.0
      ? 0.45
      : numericDiameter <= 2.25
      ? 0.85
      : numericDiameter <= 2.5
      ? 1.25
      : 1.75;
  const shapeAdd = currentShape.extraCost;
  const finishAdd = selectedFinish === 'dual-plated' ? 0.4 : 0;
  const unitPrice = (baseRate + sizeAdd + shapeAdd + finishAdd).toFixed(2);
  const estimatedTotal = (parseFloat(unitPrice) * effectiveQuantity).toFixed(2);

  // Ensure Quote opens at top and every step change starts from top cleanly
  useLayoutEffect(() => {
    scrollQuoteToTop();
  }, [step, isSubmitted, activeQuoteId, scrollQuoteToTop]);

  // Navigation handlers
  const handleNext = () => {
    if (step === 4 && isSubmitBlocked) return;
    if (step < 4) {
      setStep((s) => s + 1);
      scrollQuoteToTop();
    } else {
      markQuoteSubmitted();
      setIsSubmitted(true);
      scrollQuoteToTop();
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep((s) => s - 1);
      scrollQuoteToTop();
    } else if (webMode && window.history.length <= 1) {
      navigate('/');
    } else {
      navigate(-1);
    }
  };

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      updateDraft({ addons: next });
      return next;
    });
  };

  // -------------------------------------------------------------------------
  // SUCCESS STATE (AFTER SUBMISSION)
  // -------------------------------------------------------------------------
  if (isSubmitted) {
    return (
      <div ref={quoteRootRef} className="flex flex-col flex-1 min-h-full justify-between bg-[#F4F3EA]">
        <div
          className={`px-[12px] pt-[24px] pb-[20px] flex flex-col gap-[20px] w-full text-center items-center ${
            webMode ? 'max-w-[560px] mx-auto' : ''
          }`}
        >
          <div className="w-[64px] h-[64px] rounded-full bg-[#E7ECD2] border-2 border-[#4A5A1E] flex items-center justify-center text-[#4A5A1E] mt-4">
            <Check className="w-[32px] h-[32px] stroke-[2.5]" />
          </div>

          <div className="flex flex-col gap-[6px]">
            <span className="font-sans text-[12px] font-semibold tracking-wider text-[#4A5A1E] uppercase">
              Quote Request Submitted
            </span>
            <h1 className="font-display font-bold text-[21px] leading-[25px] uppercase tracking-[0.02em] text-[#1B1C16]">
              Request Received!
            </h1>
            <p className="font-sans text-[13px] leading-[18px] text-[#5E6350] max-w-[340px] mx-auto">
              Reference: <strong className="text-[#1B1C16]">{activeQuoteId}</strong>. Our art department will review your specifications and email your 3D digital proof to{' '}
              <span className="text-[#1B1C16] font-medium">{email}</span> within 24 hours.
            </p>
          </div>

          {/* Quick summary card */}
          <div className="w-full bg-white border border-[#D9DCC8] rounded-[10px] p-[16px] text-left flex flex-col gap-[12px]">
            <div className="flex items-center justify-between border-b border-[#D9DCC8] pb-[10px]">
              <div>
                <div className="font-display font-semibold text-[15px] text-[#1B1C16] uppercase">
                  {selectedQuantity}x {currentProduct.name}
                </div>
                <div className="font-sans text-[12px] text-[#5E6350]">
                  {currentShape.label} · {displayDiameter} in · {finishOptions.find((f) => f.value === selectedFinish)?.label}
                </div>
              </div>
              <div className="text-right">
                <div className="font-display font-bold text-[16px] text-[#4A5A1E]">
                  ${estimatedTotal}
                </div>
                <div className="font-sans text-[11px] text-[#5E6350]">
                  ${unitPrice} / piece
                </div>
              </div>
            </div>

            <div className="flex items-center gap-[8px] text-[12px] text-[#4A5A1E] bg-[#E7ECD2] p-[10px] rounded-[6px]">
              <Clock className="w-[16px] h-[16px] shrink-0" />
              <span>Standard delivery: 12–15 business days following proof approval.</span>
            </div>

            {aiStatus === 'ready' && aiFrontImageUrl && isSupportedStaticImageUrl(aiFrontImageUrl) && (
              <div className="flex items-center gap-[10px] border border-[#D9DCC8] bg-[#FAF9F5] p-[8px] rounded-[6px]">
                <div className="flex items-center gap-[4px] shrink-0">
                  <img
                    src={aiFrontImageUrl}
                    alt="Attached AI Coin Front"
                    className="w-[46px] h-[46px] rounded-[4px] object-contain border border-[#D9DCC8] bg-white shrink-0"
                  />
                  {aiBackImageUrl && isSupportedStaticImageUrl(aiBackImageUrl) && (
                    <img
                      src={aiBackImageUrl}
                      alt="Attached AI Coin Back"
                      className="w-[46px] h-[46px] rounded-[4px] object-contain border border-[#D9DCC8] bg-white shrink-0"
                    />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="font-display text-[11px] uppercase font-bold text-[#1B1C16]">
                    {aiBackImageUrl && isSupportedStaticImageUrl(aiBackImageUrl)
                      ? 'AI Concept Attached (Front & Back)'
                      : 'AI Concept Attached (Front)'}
                  </div>
                  <div className="font-sans text-[11px] text-[#5E6350] truncate">
                    {currentShape.label} · {displayDiameter} in · {currentFinishLabel}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="w-full flex flex-col gap-[10px] pt-2">
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="w-full h-[48px] bg-[#FFCC00] text-[#1B1C16] font-display font-bold text-[14px] uppercase tracking-[0.1em] rounded-[6px] border-b-2 border-b-[#B38F00] hover:bg-[#E6B800] active:translate-y-[1px] transition-all flex items-center justify-center gap-2"
            >
              <span>Track in Orders</span>
              <ArrowRight className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={handleStartFreshQuote}
              className="w-full h-[44px] bg-white border border-[#D9DCC8] text-[#1B1C16] font-sans text-[13px] font-semibold rounded-[6px] hover:bg-[#F4F3EA] transition-all"
            >
              Start Another Quote
            </button>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // MAIN QUOTE BUILDER MULTI-STEP RENDER
  // -------------------------------------------------------------------------
  return (
    <div ref={quoteRootRef} className="flex flex-col flex-1 min-h-full justify-between bg-[#F4F3EA]">
      {/* Content area: Padding 16px 12px 0, 16px gap */}
      <div
        className={`flex flex-col gap-[16px] w-full ${
          webMode ? 'px-[12px] sm:px-[4px] pt-[16px] pb-[24px]' : 'px-[12px] pt-[16px] pb-[20px]'
        }`}
      >
        {/* Quote Scope Header (Quote ID + Switcher + New Quote) */}
        <div className="flex flex-wrap items-center justify-between gap-[6px] bg-white border border-[#D9DCC8] rounded-[8px] px-[10px] py-[6px]">
          <div className="flex items-center gap-[6px] min-w-0">
            <span className="font-display text-[11px] font-bold uppercase tracking-wider text-[#4A5A1E]">
              {activeQuoteId}
            </span>
            {aiStatus === 'ready' && aiImageUrl && (
              <span className="px-[6px] py-[1px] rounded-[4px] bg-[#E7ECD2] text-[#3D4C11] font-sans text-[10px] font-semibold">
                Preview Saved
              </span>
            )}
          </div>
          <div className="flex items-center gap-[6px]">
            {Object.keys(quotes).length > 1 && (
              <select
                aria-label="Switch saved quote"
                value={activeQuoteId}
                onChange={(e) => handleSwitchQuote(e.target.value)}
                className="h-[26px] max-w-[140px] px-[6px] bg-[#FAF9F5] border border-[#D9DCC8] rounded-[5px] font-sans text-[11px] text-[#1B1C16] focus:outline-none focus:border-[#4A5A1E]"
              >
                {Object.values(quotes)
                  .slice()
                  .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
                  .map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.id}
                      {q.aiGeneratedImageUrl ? ' (Preview)' : ''}
                    </option>
                  ))}
              </select>
            )}
            <button
              type="button"
              onClick={handleStartFreshQuote}
              className="h-[26px] px-[8px] rounded-[5px] bg-[#F4F3EA] border border-[#C9CDB4] text-[#1B1C16] font-display text-[10px] uppercase font-bold hover:bg-[#E7ECD2] transition-colors cursor-pointer"
            >
              + New Quote
            </button>
          </div>
        </div>

        {/* Progress block */}
        <div className="flex flex-col w-full">
          <div className="flex items-center justify-between text-[12px] text-[#5E6350] font-sans">
            <span className="font-medium">Step {step} of 4</span>
            <span className="text-[#3A3D2E] font-semibold">{stepName}</span>
          </div>
          {/* 6px track #D9DCC8 radius 3 with an olive fill */}
          <div className="w-full h-[6px] bg-[#D9DCC8] rounded-[3px] overflow-hidden mt-[6px]">
            <div
              className="h-full bg-[#4A5A1E] rounded-[3px] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* ================================================================= */}
        {/* STEP 1: PRODUCT TYPE */}
        {/* ================================================================= */}
        {step === 1 && (
          <div className="flex flex-col gap-[16px] animate-fadeIn">
            <div>
              <h1 className="font-display font-bold text-[21px] leading-[25px] uppercase tracking-[0.02em] text-[#1B1C16]">
                Choose Product
              </h1>
              <p className="font-sans text-[13px] leading-[18px] text-[#5E6350] mt-1">
                Select the tactical or commemorative item to build and quote.
              </p>
            </div>

            {/* Product Grid */}
            <div className={`grid gap-[10px] ${webMode ? 'grid-cols-2 md:grid-cols-4' : 'grid-cols-2'}`}>
              {productOptions.map((prod) => {
                const isSelected = selectedProduct === prod.id;
                const IconComponent = prod.icon;
                return (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => handleSelectProduct(prod.id)}
                    className={`relative p-[12px] rounded-[10px] text-left flex flex-col justify-between min-h-[110px] transition-all select-none ${
                      isSelected
                        ? 'bg-[#E7ECD2] border-2 border-[#4A5A1E]'
                        : 'bg-white border border-[#D9DCC8] hover:border-[#4A5A1E]/50'
                    }`}
                  >
                    {prod.tag && (
                      <span className="absolute top-[8px] right-[8px] px-[6px] py-[2px] bg-[#FFF3BF] text-[#1B1C16] font-display font-bold text-[9px] uppercase tracking-wider rounded-[3px]">
                        {prod.tag}
                      </span>
                    )}

                    <div className="flex items-center gap-[8px] mb-[6px]">
                      <div
                        className={`w-[28px] h-[28px] rounded-[6px] flex items-center justify-center ${
                          isSelected ? 'bg-[#4A5A1E] text-white' : 'bg-[#F4F3EA] text-[#4A5A1E]'
                        }`}
                      >
                        <IconComponent className="w-[16px] h-[16px]" />
                      </div>
                    </div>

                    <div>
                      <div className="font-display font-semibold text-[14px] leading-[18px] text-[#1B1C16] uppercase">
                        {prod.name}
                      </div>
                      <div className="font-sans text-[11px] leading-[15px] text-[#5E6350] mt-1 line-clamp-2">
                        {prod.headline}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Guarantee Note */}
            <div className="flex items-center gap-[10px] p-[12px] rounded-[8px] bg-white border border-[#D9DCC8]">
              <Shield className="w-[20px] h-[20px] text-[#4A5A1E] shrink-0" />
              <div className="font-sans text-[12px] leading-[16px] text-[#5E6350]">
                <strong className="text-[#1B1C16]">Law enforcement & military vendor:</strong> Free design services and zero mold charges across all custom product categories.
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* STEP 2: SIZE AND QUANTITY (Exact Prototype UI) */}
        {/* ================================================================= */}
        {step === 2 && (
          <div className="flex flex-col gap-[16px] animate-fadeIn">
            {/* Title: Dynamic based on product */}
            <h1 className="font-display font-bold text-[21px] leading-[25px] uppercase tracking-[0.02em] text-[#1B1C16]">
              {currentProduct.id === 'challenge-coin' ? 'Challenge coin' : currentProduct.name}
            </h1>

            {/* SHAPE Section */}
            <div className="flex flex-col gap-[8px]">
              <span className="font-display font-semibold text-[14px] uppercase tracking-[0.08em] text-[#3A3D2E]">
                Shape
              </span>
              <div className={`grid gap-[8px] ${webMode ? 'grid-cols-3 sm:grid-cols-5' : 'grid-cols-3'}`}>
                {shapeOptions.map((opt) => {
                  const isSelected = selectedShape === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSelectShape(opt.value)}
                      className={`p-[10px] rounded-[8px] flex flex-col items-center justify-center text-center gap-[5px] transition-all select-none ${
                        isSelected
                          ? 'bg-[#E7ECD2] border-2 border-[#4A5A1E]'
                          : 'bg-white border border-[#D9DCC8] hover:border-[#4A5A1E]/50'
                      }`}
                    >
                      <ShapeOutlineSvg
                        shape={opt.value}
                        className={`w-[28px] h-[28px] ${
                          isSelected ? 'text-[#4A5A1E]' : 'text-[#5E6350]'
                        }`}
                      />
                      <span className="font-display font-semibold text-[13px] leading-[16px] uppercase text-[#1B1C16]">
                        {opt.label}
                      </span>
                      <span className="font-sans text-[10.5px] leading-[13px] text-[#5E6350]">
                        {opt.caption}
                      </span>
                    </button>
                  );
                })}
              </div>
              {selectedShape === 'custom' && (
                <div className="flex flex-col gap-[4px] bg-white border border-[#C9CDB4] rounded-[8px] p-[10px]">
                  <label
                    htmlFor="custom-shape-desc"
                    className="font-sans text-[11px] font-semibold uppercase tracking-wider text-[#3A3D2E]"
                  >
                    Describe Custom Cutout Shape
                  </label>
                  <input
                    id="custom-shape-desc"
                    type="text"
                    value={customShapeDescription}
                    onChange={(e) => handleCustomShapeChange(e.target.value)}
                    placeholder="e.g. Maltese cross, hexagon, state outline"
                    className="h-[38px] px-[10px] bg-[#FAF9F5] border border-[#D9DCC8] rounded-[6px] text-[13px] font-sans text-[#1B1C16] focus:outline-none focus:border-[#4A5A1E]"
                  />
                </div>
              )}
            </div>

            {/* DIAMETER Section */}
            <div className="flex flex-col gap-[8px]">
              <span className="font-display font-semibold text-[14px] uppercase tracking-[0.08em] text-[#3A3D2E]">
                {selectedShape === 'round' ? 'Diameter' : 'Size / Length'}
              </span>
              <div className={`grid gap-[8px] ${webMode ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2'}`}>
                {activeSizeOptions.map((opt) => {
                  const isSelected = selectedDiameter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSelectDiameter(opt.value)}
                      className={`h-[68px] px-[12px] py-[10px] rounded-[8px] flex flex-col justify-center text-left transition-all select-none ${
                        isSelected
                          ? 'bg-[#E7ECD2] border-2 border-[#4A5A1E]'
                          : 'bg-white border border-[#D9DCC8] hover:border-[#4A5A1E]/50'
                      }`}
                    >
                      <span className="font-display font-semibold text-[17px] leading-[22px] text-[#1B1C16]">
                        {opt.size}
                      </span>
                      <span className="font-sans text-[12px] leading-[16px] text-[#5E6350]">
                        {opt.caption}
                      </span>
                    </button>
                  );
                })}
              </div>
              {/* Manual Size Input */}
              <div className="flex items-center justify-between gap-[10px] bg-white border border-[#D9DCC8] rounded-[8px] px-[12px] h-[44px] focus-within:border-[#4A5A1E] transition-colors">
                <label
                  htmlFor="manual-size-input"
                  className="font-sans text-[12px] font-medium text-[#5E6350] shrink-0"
                >
                  Custom size
                </label>
                <div className="flex items-center gap-[6px] flex-1 justify-end">
                  <input
                    id="manual-size-input"
                    type="text"
                    inputMode="decimal"
                    value={selectedDiameter}
                    onChange={(e) => handleManualDiameterChange(e.target.value)}
                    onBlur={handleManualDiameterBlur}
                    placeholder="e.g. 1.85"
                    className="w-[88px] text-right font-sans text-[14px] font-semibold text-[#1B1C16] bg-transparent focus:outline-none"
                  />
                  <span className="font-sans text-[12px] font-semibold text-[#5E6350] bg-[#F4F3EA] px-[7px] py-[2px] rounded-[4px] border border-[#D9DCC8]">
                    in
                  </span>
                </div>
              </div>
            </div>

            {/* QUANTITY Section */}
            <div className="flex flex-col gap-[8px]">
              <span className="font-display font-semibold text-[14px] uppercase tracking-[0.08em] text-[#3A3D2E]">
                Quantity
              </span>
              {/* Segmented control: white, 1px #D9DCC8, radius 8, padding 4px, 4px gap, 4 equal 40px segments */}
              <Segmented
                options={quantityOptions}
                value={selectedQuantity}
                onChange={(val) => handleSelectQuantityPreset(Number(val))}
              />
              {/* Manual Quantity Input */}
              <div className="flex items-center justify-between gap-[10px] bg-white border border-[#D9DCC8] rounded-[8px] px-[12px] h-[44px] focus-within:border-[#4A5A1E] transition-colors">
                <label
                  htmlFor="manual-quantity-input"
                  className="font-sans text-[12px] font-medium text-[#5E6350] shrink-0"
                >
                  Custom quantity
                </label>
                <div className="flex items-center gap-[6px] flex-1 justify-end">
                  <input
                    id="manual-quantity-input"
                    type="text"
                    inputMode="numeric"
                    value={quantityInput}
                    onChange={(e) => handleManualQuantityChange(e.target.value)}
                    onBlur={handleManualQuantityBlur}
                    placeholder="e.g. 150"
                    className="w-[88px] text-right font-sans text-[14px] font-semibold text-[#1B1C16] bg-transparent focus:outline-none"
                  />
                  <span className="font-sans text-[12px] font-semibold text-[#5E6350] bg-[#F4F3EA] px-[7px] py-[2px] rounded-[4px] border border-[#D9DCC8]">
                    pcs
                  </span>
                </div>
              </div>
            </div>

            {/* FINISH Section */}
            <div className="flex flex-col gap-[8px]">
              <span className="font-display font-semibold text-[14px] uppercase tracking-[0.08em] text-[#3A3D2E]">
                Finish
              </span>
              {/* Wrapping chips */}
              <div className="flex flex-wrap gap-[8px]">
                {finishOptions.map((f) => {
                  const isSelected = selectedFinish === f.value;
                  return (
                    <Chip
                      key={f.value}
                      active={isSelected}
                      onClick={() => handleSelectFinish(f.value)}
                    >
                      {f.label}
                    </Chip>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* STEP 3: ARTWORK & PLATING */}
        {/* ================================================================= */}
        {step === 3 && (
          <div className="flex flex-col gap-[16px] animate-fadeIn">
            <div>
              <h1 className="font-display font-bold text-[21px] leading-[25px] uppercase tracking-[0.02em] text-[#1B1C16]">
                Artwork & Details
              </h1>
              <p className="font-sans text-[13px] leading-[18px] text-[#5E6350] mt-1">
                Configure your artwork source, relief depth, and specialty coin edges.
              </p>
            </div>

            {/* ARTWORK STATUS */}
            <div className="flex flex-col gap-[8px]">
              <span className="font-display font-semibold text-[14px] uppercase tracking-[0.08em] text-[#3A3D2E]">
                Artwork Status
              </span>
              <div className="flex flex-col gap-[8px]">
                {artworkOptions.map((opt) => {
                  const isSelected = artworkStatus === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setArtworkStatus(opt.id);
                        updateDraft({ artworkStatus: opt.id });
                      }}
                      className={`p-[12px] rounded-[8px] text-left transition-all ${
                        isSelected
                          ? 'bg-[#E7ECD2] border-2 border-[#4A5A1E]'
                          : 'bg-white border border-[#D9DCC8] hover:border-[#4A5A1E]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display font-semibold text-[15px] uppercase text-[#1B1C16]">
                          {opt.title}
                        </span>
                        <div
                          className={`w-[16px] h-[16px] rounded-full border flex items-center justify-center ${
                            isSelected
                              ? 'border-[#4A5A1E] bg-[#4A5A1E]'
                              : 'border-[#C9CDB4] bg-white'
                          }`}
                        >
                          {isSelected && <div className="w-[6px] h-[6px] rounded-full bg-white" />}
                        </div>
                      </div>
                      <p className="font-sans text-[12px] leading-[16px] text-[#5E6350] mt-1">
                        {opt.desc}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Upload Dropzone if "upload" selected */}
              {artworkStatus === 'upload' && (
                <div className="mt-1 border-2 border-dashed border-[#C9CDB4] rounded-[8px] bg-white p-[14px] flex flex-col items-center justify-center text-center gap-[6px]">
                  <UploadCloud className="w-[28px] h-[28px] text-[#4A5A1E]" />
                  <div className="font-sans text-[13px] font-semibold text-[#1B1C16]">
                    Upload reference logo, badge, or sketch
                  </div>
                  <div className="font-sans text-[11px] text-[#5E6350]">
                    Static PNG, JPG, or WebP · Max 4MB
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleReferenceFileChange}
                    className="hidden"
                    id="reference-artwork-upload"
                  />
                  {uploadedFileName && referenceArtworkDataUrl ? (
                    <div className="flex items-center justify-between w-full max-w-[300px] bg-[#E7ECD2] border border-[#C9CDB4] px-[10px] py-[6px] rounded-[6px] mt-2 gap-[8px]">
                      <div className="flex items-center gap-[8px] min-w-0">
                        <img
                          src={referenceArtworkDataUrl}
                          alt="Uploaded reference preview"
                          className="w-[28px] h-[28px] rounded-[4px] object-cover border border-[#C9CDB4] bg-white shrink-0"
                        />
                        <span className="font-sans text-[12px] font-medium text-[#1B1C16] truncate">
                          {uploadedFileName}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemoveReferenceFile}
                        className="font-sans text-[11px] text-[#5E6350] hover:text-[#B3262E] ml-2 shrink-0 underline"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <label
                      htmlFor="reference-artwork-upload"
                      className="mt-2 px-3 py-1.5 bg-[#4A5A1E] text-white rounded-[4px] font-sans text-[11px] font-medium cursor-pointer hover:bg-[#3D4C11] transition-colors"
                    >
                      Choose Reference Image
                    </label>
                  )}
                  {uploadError && (
                    <p className="font-sans text-[11px] text-[#B3262E] mt-1">{uploadError}</p>
                  )}
                </div>
              )}
            </div>

            {/* EXACT COIN TEXT & DESIGN DESCRIPTION */}
            <div className="flex flex-col gap-[10px] bg-white border border-[#D9DCC8] rounded-[8px] p-[12px]">
              <div className="flex flex-col gap-[4px]">
                <label
                  htmlFor="coin-exact-text"
                  className="font-display font-semibold text-[13px] uppercase tracking-[0.06em] text-[#3A3D2E]"
                >
                  Exact Coin Text / Lettering (Optional)
                </label>
                <input
                  id="coin-exact-text"
                  type="text"
                  value={coinText}
                  onChange={(e) => {
                    setCoinText(e.target.value);
                    updateDraft({ coinText: e.target.value });
                  }}
                  placeholder="Exact spelling only, or leave blank for no text"
                  className="h-[38px] px-[10px] bg-[#FAF9F5] border border-[#D9DCC8] rounded-[6px] text-[13px] font-sans text-[#1B1C16] focus:outline-none focus:border-[#4A5A1E]"
                />
              </div>

              <div className="flex flex-col gap-[4px]">
                <label
                  htmlFor="coin-design-notes"
                  className="font-display font-semibold text-[13px] uppercase tracking-[0.06em] text-[#3A3D2E]"
                >
                  Center Emblem / Design Details (Optional)
                </label>
                <textarea
                  id="coin-design-notes"
                  rows={2}
                  value={designNotes}
                  onChange={(e) => {
                    setDesignNotes(e.target.value);
                    updateDraft({ designNotes: e.target.value });
                  }}
                  placeholder="Describe only the symbols or emblem you want shown..."
                  className="px-[10px] py-[7px] bg-[#FAF9F5] border border-[#D9DCC8] rounded-[6px] text-[13px] font-sans text-[#1B1C16] focus:outline-none focus:border-[#4A5A1E] resize-none"
                />
              </div>
            </div>

            {/* ENAMEL COLORS */}
            <div className="flex flex-col gap-[8px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-semibold text-[14px] uppercase tracking-[0.08em] text-[#3A3D2E]">
                  Enamel Colors
                </span>
                <span className="font-sans text-[11px] text-[#5E6350]">
                  {enamelColors.length === 0 ? 'Default: All Metal' : `${enamelColors.length} selected`}
                </span>
              </div>
              <div className="flex flex-wrap gap-[8px]">
                {enamelColorPresets.map((color) => (
                  <Chip
                    key={color}
                    active={enamelColors.includes(color)}
                    onClick={() => handleToggleColor(color)}
                  >
                    {color}
                  </Chip>
                ))}
                {enamelColors
                  .filter((c) => !enamelColorPresets.includes(c))
                  .map((customColor) => (
                    <Chip
                      key={customColor}
                      active
                      onClick={() => handleToggleColor(customColor)}
                    >
                      {customColor}
                    </Chip>
                  ))}
              </div>
              <div className="flex items-center gap-[6px]">
                <input
                  type="text"
                  value={customColorInput}
                  onChange={(e) => setCustomColorInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomColor();
                    }
                  }}
                  placeholder="Add custom enamel color (e.g. Burnt Orange)"
                  className="flex-1 min-w-0 h-[36px] px-[10px] bg-white border border-[#D9DCC8] rounded-[6px] text-[12px] font-sans text-[#1B1C16] focus:outline-none focus:border-[#4A5A1E]"
                />
                <button
                  type="button"
                  onClick={handleAddCustomColor}
                  className="h-[36px] px-[12px] bg-[#E7ECD2] border border-[#C9CDB4] text-[#3D4C11] font-display text-[11px] uppercase font-bold rounded-[6px] hover:bg-[#dce4bd] transition-colors shrink-0 cursor-pointer"
                >
                  Add Color
                </button>
              </div>
            </div>

            {/* RELIEF / DIMENSION */}
            <div className="flex flex-col gap-[8px]">
              <span className="font-display font-semibold text-[14px] uppercase tracking-[0.08em] text-[#3A3D2E]">
                Relief & Sculpting
              </span>
              <div className="grid grid-cols-2 gap-[8px]">
                <button
                  type="button"
                  onClick={() => {
                    setRelief('2d');
                    updateDraft({ relief: '2d' });
                  }}
                  className={`p-[10px] rounded-[8px] text-left transition-all ${
                    relief === '2d'
                      ? 'bg-[#E7ECD2] border-2 border-[#4A5A1E]'
                      : 'bg-white border border-[#D9DCC8]'
                  }`}
                >
                  <div className="font-display font-semibold text-[15px] uppercase text-[#1B1C16]">
                    2D Classic
                  </div>
                  <div className="font-sans text-[11px] text-[#5E6350] mt-1">
                    Flat multi-level metal with sharp color fills
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setRelief('3d');
                    updateDraft({ relief: '3d' });
                  }}
                  className={`p-[10px] rounded-[8px] text-left relative transition-all ${
                    relief === '3d'
                      ? 'bg-[#E7ECD2] border-2 border-[#4A5A1E]'
                      : 'bg-white border border-[#D9DCC8]'
                  }`}
                >
                  <span className="absolute top-[6px] right-[6px] px-[5px] py-[1px] bg-[#FFF3BF] text-[#1B1C16] font-display font-bold text-[9px] uppercase rounded-[3px]">
                    POPULAR
                  </span>
                  <div className="font-display font-semibold text-[15px] uppercase text-[#1B1C16]">
                    3D Sculpted
                  </div>
                  <div className="font-sans text-[11px] text-[#5E6350] mt-1">
                    Dynamic sculpted curves for faces, seals & badges
                  </div>
                </button>
              </div>
            </div>

            {/* EDGE PROFILE */}
            <div className="flex flex-col gap-[8px]">
              <span className="font-display font-semibold text-[14px] uppercase tracking-[0.08em] text-[#3A3D2E]">
                Edge Style
              </span>
              <div className="flex flex-wrap gap-[8px]">
                {edgeOptions.map((e) => {
                  const isSelected = edgeStyle === e.value;
                  return (
                    <Chip
                      key={e.value}
                      active={isSelected}
                      onClick={() => {
                        setEdgeStyle(e.value);
                        updateDraft({ edgeStyle: e.value });
                      }}
                    >
                      {e.label}
                    </Chip>
                  );
                })}
              </div>
            </div>

            {/* OPTIONAL ADD-ONS */}
            <div className="flex flex-col gap-[8px]">
              <span className="font-display font-semibold text-[14px] uppercase tracking-[0.08em] text-[#3A3D2E]">
                Optional Add-ons
              </span>
              <div className="flex flex-col gap-[6px]">
                {addonOptions.map((a) => {
                  const isSelected = selectedAddons.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => toggleAddon(a.id)}
                      className={`px-[12px] py-[8px] rounded-[6px] text-left flex items-center justify-between transition-all ${
                        isSelected
                          ? 'bg-[#E7ECD2] border border-[#4A5A1E]'
                          : 'bg-white border border-[#D9DCC8]'
                      }`}
                    >
                      <span className="font-sans text-[12px] font-medium text-[#1B1C16]">
                        {a.label}
                      </span>
                      <div
                        className={`w-[16px] h-[16px] rounded-[4px] border flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-[#4A5A1E] border-[#4A5A1E] text-white'
                            : 'border-[#C9CDB4] bg-white'
                        }`}
                      >
                        {isSelected && <Check className="w-[12px] h-[12px] stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* STEP 4: REVIEW & SUBMIT */}
        {/* ================================================================= */}
        {step === 4 && (
          <div className="flex flex-col gap-[16px] animate-fadeIn">
            <div>
              <h1 className="font-display font-bold text-[21px] leading-[25px] uppercase tracking-[0.02em] text-[#1B1C16]">
                Review Quote
              </h1>
              <p className="font-sans text-[13px] leading-[18px] text-[#5E6350] mt-1">
                Confirm your AI coin concept, specs, and delivery details to receive your formal estimate.
              </p>
            </div>

            <div className={webMode ? 'grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-[18px] items-start' : 'flex flex-col gap-[16px]'}>
              {/* AI Coin Preview Card (Option B) */}
              <AiCoinPreviewCard
                specs={aiSpecs}
                confirmedSpecs={confirmedSpecsSnapshot}
                validationIssues={validationIssues}
                status={aiStatus}
                imageUrl={aiImageUrl}
                frontImageUrl={aiFrontImageUrl}
                backImageUrl={aiBackImageUrl}
                assetId={aiAssetId}
                frontAssetId={aiFrontAssetId}
                backAssetId={aiBackAssetId}
                promptUsed={aiPromptUsed}
                frontPromptUsed={aiFrontPromptUsed}
                backPromptUsed={aiBackPromptUsed}
                errorMessage={aiError}
                backErrorMessage={aiBackError}
                isBackGenerating={isBackGenerating}
                specsOutdated={specsOutdated}
                specsModifiedAfterPreview={specsModifiedAfterPreview}
                generationCount={aiGenCount}
                onGenerate={triggerAiGeneration}
                onRetryBack={handleRetryBack}
                onSkip={handleSkipAi}
                onChangeSide={handleChangeAiSide}
              />

              <div className="flex flex-col gap-[16px]">
                {/* Summary Card */}
            <div className="bg-white border border-[#D9DCC8] rounded-[10px] p-[14px] flex flex-col gap-[12px]">
              <div className="flex items-center justify-between border-b border-[#D9DCC8] pb-[10px]">
                <div>
                  <div className="font-display font-semibold text-[15px] text-[#1B1C16] uppercase">
                    {selectedQuantity}x {currentProduct.name}
                  </div>
                  <div className="font-sans text-[12px] text-[#5E6350]">
                    {currentShape.label} · {displayDiameter} in · {finishOptions.find((f) => f.value === selectedFinish)?.label}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-display font-bold text-[16px] text-[#4A5A1E]">
                    ${estimatedTotal}
                  </div>
                  <div className="font-sans text-[11px] text-[#5E6350]">
                    ${unitPrice} / piece
                  </div>
                </div>
              </div>

              {/* Spec Rows */}
              <div className="grid grid-cols-2 gap-x-[12px] gap-y-[6px] text-[12px]">
                <div>
                  <span className="text-[#5E6350]">Product:</span>{' '}
                  <strong className="text-[#1B1C16] font-medium">{currentProduct.name}</strong>
                </div>
                <div>
                  <span className="text-[#5E6350]">Shape:</span>{' '}
                  <strong className="text-[#1B1C16] font-medium">{currentShape.label}</strong>
                </div>
                <div>
                  <span className="text-[#5E6350]">Size:</span>{' '}
                  <strong className="text-[#1B1C16] font-medium">{displayDiameter} in</strong>
                </div>
                <div>
                  <span className="text-[#5E6350]">Quantity:</span>{' '}
                  <strong className="text-[#1B1C16] font-medium">{selectedQuantity} pcs</strong>
                </div>
                <div>
                  <span className="text-[#5E6350]">Plating:</span>{' '}
                  <strong className="text-[#1B1C16] font-medium">
                    {finishOptions.find((f) => f.value === selectedFinish)?.label}
                  </strong>
                </div>
                <div>
                  <span className="text-[#5E6350]">Relief:</span>{' '}
                  <strong className="text-[#1B1C16] font-medium">
                    {relief === '3d' ? '3D Sculpted' : '2D Classic'}
                  </strong>
                </div>
                <div>
                  <span className="text-[#5E6350]">Edge:</span>{' '}
                  <strong className="text-[#1B1C16] font-medium">
                    {edgeOptions.find((e) => e.value === edgeStyle)?.label}
                  </strong>
                </div>
                <div>
                  <span className="text-[#5E6350]">Mold fee:</span>{' '}
                  <strong className="text-[#4A5A1E] font-medium">$0.00 (FREE)</strong>
                </div>
                <div>
                  <span className="text-[#5E6350]">Design proof:</span>{' '}
                  <strong className="text-[#4A5A1E] font-medium">$0.00 (FREE)</strong>
                </div>
              </div>

              <div className="border-t border-[#D9DCC8] pt-[8px] flex items-center justify-between text-[11px] text-[#5E6350]">
                <span>Shipping: Free to all US / APO / FPO bases</span>
                <span>Turnaround: 12–15 Days</span>
              </div>
            </div>

            {/* Contact Information Form */}
            <div className="bg-white border border-[#D9DCC8] rounded-[10px] p-[14px] flex flex-col gap-[10px]">
              <span className="font-display font-semibold text-[14px] uppercase tracking-[0.08em] text-[#3A3D2E]">
                Contact & Delivery Info
              </span>

              <div className="flex flex-col gap-1">
                <label className="font-sans text-[11px] font-semibold text-[#5E6350] uppercase tracking-wider">
                  Agency / Unit / Department Name
                </label>
                <input
                  type="text"
                  value={unitName}
                  onChange={(e) => {
                    setUnitName(e.target.value);
                    updateDraft({ agencyName: e.target.value });
                  }}
                  className="h-[40px] px-3 bg-white border border-[#D9DCC8] rounded-[6px] text-[#1B1C16] text-[13px] font-sans focus:outline-none focus:border-[#4A5A1E]"
                  placeholder="e.g. Hillsborough County Sheriff's Office"
                />
              </div>

              <div className="grid grid-cols-2 gap-[8px]">
                <div className="flex flex-col gap-1">
                  <label className="font-sans text-[11px] font-semibold text-[#5E6350] uppercase tracking-wider">
                    Contact Name
                  </label>
                  <input
                    type="text"
                    value={contactName}
                    onChange={(e) => {
                      setContactName(e.target.value);
                      updateDraft({ contactName: e.target.value });
                    }}
                    className="h-[40px] px-3 bg-white border border-[#D9DCC8] rounded-[6px] text-[#1B1C16] text-[13px] font-sans focus:outline-none focus:border-[#4A5A1E]"
                    placeholder="Sgt. J. Miller"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-sans text-[11px] font-semibold text-[#5E6350] uppercase tracking-wider">
                    Official Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      updateDraft({ contactEmail: e.target.value });
                    }}
                    className="h-[40px] px-3 bg-white border border-[#D9DCC8] rounded-[6px] text-[#1B1C16] text-[13px] font-sans focus:outline-none focus:border-[#4A5A1E]"
                    placeholder="officer@agency.gov"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-[8px]">
                <div className="flex flex-col gap-1">
                  <label className="font-sans text-[11px] font-semibold text-[#5E6350] uppercase tracking-wider">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      updateDraft({ contactPhone: e.target.value });
                    }}
                    className="h-[40px] px-3 bg-white border border-[#D9DCC8] rounded-[6px] text-[#1B1C16] text-[13px] font-sans focus:outline-none focus:border-[#4A5A1E]"
                    placeholder="(813) 247-8200"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-sans text-[11px] font-semibold text-[#5E6350] uppercase tracking-wider">
                    Event / Deadline
                  </label>
                  <input
                    type="text"
                    value={deadline}
                    onChange={(e) => {
                      setDeadline(e.target.value);
                      updateDraft({ deadline: e.target.value });
                    }}
                    className="h-[40px] px-3 bg-white border border-[#D9DCC8] rounded-[6px] text-[#1B1C16] text-[13px] font-sans focus:outline-none focus:border-[#4A5A1E]"
                    placeholder="Oct 12"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-sans text-[11px] font-semibold text-[#5E6350] uppercase tracking-wider">
                  Special Notes or Inscription
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => {
                    setNotes(e.target.value);
                    updateDraft({ notes: e.target.value });
                  }}
                  className="px-3 py-2 bg-white border border-[#D9DCC8] rounded-[6px] text-[#1B1C16] text-[13px] font-sans focus:outline-none focus:border-[#4A5A1E] resize-none"
                  placeholder="Need sharp 3D relief on the star and cross..."
                />
              </div>
            </div>

            {/* Zero-Risk Reassurance Card */}
            <div className="bg-[#E7ECD2] border border-[#C9CDB4] rounded-[8px] p-[12px] flex items-start gap-[10px]">
              <CheckCircle2 className="w-[18px] h-[18px] text-[#4A5A1E] shrink-0 mt-[1px]" />
              <div className="font-sans text-[12px] leading-[16px] text-[#3A3D2E]">
                <strong className="text-[#1B1C16]">No payment required now.</strong> Submitting this request sends your specifications directly to our design team. You'll receive a detailed proof and price guarantee to approve before any production begins.
              </div>
            </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Sticky bottom action bar: 72px high, white, 1px top border #D9DCC8, padding 0 12px, space-between */}
      <div
        className={`min-h-[72px] pt-[10px] bg-white border-t border-[#D9DCC8] flex items-center justify-between gap-[10px] sticky bottom-0 z-30 w-full mt-auto shrink-0 ${
          webMode ? 'px-[16px] sm:px-[24px] sm:border sm:border-b-0 sm:rounded-t-[10px]' : 'px-[12px]'
        }`}
        style={{ paddingBottom: 'calc(10px + env(safe-area-inset-bottom, 0px))' }}
      >
        <button
          type="button"
          onClick={handleBack}
          className="font-sans text-[14px] font-medium text-[#1B1C16] underline underline-offset-[3px] hover:text-[#4A5A1E] transition-colors shrink-0"
        >
          Back
        </button>

        <div className="flex flex-col items-end gap-[2px]">
          <button
            type="button"
            disabled={isSubmitBlocked}
            onClick={handleNext}
            className={`h-[48px] px-[28px] font-display font-bold text-[14px] uppercase tracking-[0.1em] rounded-[6px] border-b-2 transition-all flex items-center justify-center shrink-0 ${
              isSubmitBlocked
                ? 'bg-[#E6E5DA] text-[#5E6350] border-b-[#C9CDB4] opacity-70 cursor-not-allowed'
                : 'bg-[#FFCC00] text-[#1B1C16] border-b-[#B38F00] hover:bg-[#E6B800] active:translate-y-[1px]'
            }`}
          >
            {step === 4 ? 'Submit Quote' : 'Continue'}
          </button>
          {isSubmitBlocked && (
            <span className="font-sans text-[10px] text-[#5E6350]">
              {aiStatus === 'generating'
                ? 'Designing AI preview...'
                : 'Generate or skip AI preview above'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
