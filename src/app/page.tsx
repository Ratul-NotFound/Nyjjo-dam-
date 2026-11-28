"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  BD_CROPS,
  BD_DISTRICTS,
  DEMO_PRESETS,
  KG_PER_MAUND,
  type LanguageCode,
  type MarketAnalysisResult,
  type DemoPreset,
  type FairnessStatus,
  type AnalyzeRequestPayload,
} from "@/lib/bdMarketData";

interface SpeechRecognitionResultItem {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  readonly length: number;
  readonly isFinal?: boolean;
  [index: number]: SpeechRecognitionResultItem;
}

interface SpeechRecognitionEventLike {
  readonly resultIndex?: number;
  readonly results: {
    readonly length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  readonly error: string;
  readonly message?: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

interface CopyDictionary {
  brandTitle: string;
  brandSubtitle: string;
  voiceModuleTitle: string;
  voiceListening: string;
  voiceTapToSpeak: string;
  voiceUnsupported: string;
  voiceHint: string;
  voicePlaceholder: string;
  voiceClear: string;
  voiceAnalyzeNow: string;
  formTitle: string;
  cropLabel: string;
  retailRefPrefix: string;
  districtLabel: string;
  priceLabel: string;
  priceUnit: string;
  quantityLabel: string;
  maundUnit: string;
  kgUnit: string;
  quickDemosLabel: string;
  submitLabel: string;
  submittingLabel: string;
  emptyBadge: string;
  emptyTitle: string;
  emptySubtitle: string;
  emptyGapTitle: string;
  emptyFarmerLabel: string;
  emptyTransportLabel: string;
  emptySyndicateLabel: string;
  emptyInstruction: string;
  errorTitle: string;
  errorDismiss: string;
  scoreLabel: string;
  potentialLossLabel: string;
  noLossLabel: string;
  perLotLabel: string;
  voiceBriefingTitle: string;
  playVoice: string;
  stopVoice: string;
  speechUnsupported: string;
  waterfallTitle: string;
  retailBenchmarkLabel: string;
  farmerShareLabel: string;
  transportShareLabel: string;
  syndicateShareLabel: string;
  fairRangeLabel: string;
  tipsTitle: string;
  marketsTitle: string;
  ticketTitle: string;
  ticketBadge: string;
  copyPost: string;
  copiedPost: string;
  shareWhatsapp: string;
  statusLabels: Record<FairnessStatus, string>;
}

const UI_COPY: Record<LanguageCode, CopyDictionary> = {
  bn: {
    brandTitle: "ন্যায্যদাম এআই",
    brandSubtitle: "কৃষি ন্যায্যমূল্য টার্মিনাল",
    voiceModuleTitle: "ভয়েস ইনপুট",
    voiceListening: "শুনছি... কথা শেষ হলে স্বয়ংক্রিয়ভাবে যাচাই হবে",
    voiceTapToSpeak: "বাংলা বা ইংরেজিতে দাম বলুন",
    voiceUnsupported:
      "এই ব্রাউজারে ভয়েস রেকর্ডিং সমর্থিত নয়। নিচের ফর্মে তথ্য লিখে যাচাই করুন।",
    voiceHint: "বলুন: বগুড়ায় ৩০ মণ টমেটো ১০ টাকা বলছে",
    voicePlaceholder: "কণ্ঠে বলা তথ্য এখানে দেখা যাবে অথবা সরাসরি টাইপ করুন...",
    voiceClear: "মুছুন",
    voiceAnalyzeNow: "ভয়েস যাচাই করুন",
    formTitle: "বাজারদর যাচাই ফর্ম",
    cropLabel: "ফসল নির্বাচন",
    retailRefPrefix: "ঢাকা খুচরা",
    districtLabel: "জেলা / বাজার",
    priceLabel: "প্রস্তাবিত দর",
    priceUnit: "৳ / কেজি",
    quantityLabel: "মোট পরিমাণ",
    maundUnit: "মণ",
    kgUnit: "কেজি",
    quickDemosLabel: "দ্রুত নমুনা পরীক্ষা",
    submitLabel: "ন্যায্যমূল্য যাচাই করুন",
    submittingLabel: "বাজারদর বিশ্লেষণ চলছে...",
    emptyBadge: "মার্কেট ইন্টেলিজেন্স",
    emptyTitle: "কৃষকের ন্যায্যদাম ও সিন্ডিকেট মার্জিন বিশ্লেষণ",
    emptySubtitle:
      "ফড়িয়া বা আড়তদারের দেওয়া দরের সাথে ঢাকার কারওয়ান বাজার ও আঞ্চলিক পরিবহন খরচের তুলনা দেখুন।",
    emptyGapTitle: "১০৳ কৃষক বনাম ৫০৳ খুচরা",
    emptyFarmerLabel: "কৃষক পায় (২০%)",
    emptyTransportLabel: "পরিবহন (৯%)",
    emptySyndicateLabel: "মধ্যস্বত্বভোগী মার্জিন (৭১%)",
    emptyInstruction:
      "শুরু করতে বাম পাশের মাইক্রোফোনে বলুন, ফর্ম পূরণ করুন, অথবা একটি নমুনা বেছে নিন।",
    errorTitle: "বিশ্লেষণে ত্রুটি হয়েছে",
    errorDismiss: "বন্ধ করুন",
    scoreLabel: "ন্যায্যতা স্কোর",
    potentialLossLabel: "সম্ভাব্য মোট ক্ষতি",
    noLossLabel: "ন্যায্য সীমার মধ্যে",
    perLotLabel: "সম্পূর্ণ চালানের হিসাবে",
    voiceBriefingTitle: "অডিও পরামর্শ সারাংশ",
    playVoice: "শুনুন",
    stopVoice: "থামান",
    speechUnsupported: "এই ব্রাউজারে অডিও প্লেব্যাক সমর্থিত নয়।",
    waterfallTitle: "মূল্য বিভাজন ও সিন্ডিকেট মার্জিন",
    retailBenchmarkLabel: "আনুমানিক খুচরা দর",
    farmerShareLabel: "কৃষকের প্রস্তাবিত দর",
    transportShareLabel: "পরিবহন খরচ",
    syndicateShareLabel: "সিন্ডিকেট / মধ্যস্বত্বভোগী মার্জিন",
    fairRangeLabel: "সুপারিশকৃত ন্যায্য খামার দর",
    tipsTitle: "দরদাম কৌশল",
    marketsTitle: "বিকল্প বাজার ও চ্যানেল",
    ticketTitle: "সরাসরি বিক্রির বিজ্ঞপ্তি ভাউচার",
    ticketBadge: "ডাইরেক্ট-সেল টিকিট",
    copyPost: "পোস্ট কপি করুন",
    copiedPost: "কপি হয়েছে",
    shareWhatsapp: "হোয়াটসঅ্যাপে শেয়ার",
    statusLabels: {
      EXPLOITED: "শোষণমূলক দর",
      LOW: "কম দর",
      FAIR: "ন্যায্য দর",
    },
  },
  en: {
    brandTitle: "NajorDam AI",
    brandSubtitle: "FAIR-PRICE INTELLIGENCE",
    voiceModuleTitle: "Voice Command",
    voiceListening: "Listening... auto-analyzing once speech ends",
    voiceTapToSpeak: "Speak offer details in Bangla or English",
    voiceUnsupported:
      "Voice capture is not supported in this browser. Use the precision form below.",
    voiceHint: "Say: 30 maund tomato in Bogura at 10 taka",
    voicePlaceholder: "Captured voice transcript appears here, or type directly...",
    voiceClear: "Clear",
    voiceAnalyzeNow: "Analyze Voice",
    formTitle: "Farm-Gate Price Terminal",
    cropLabel: "Crop Selection",
    retailRefPrefix: "Dhaka Retail",
    districtLabel: "District / Origin",
    priceLabel: "Offered Price",
    priceUnit: "৳ / kg",
    quantityLabel: "Total Quantity",
    maundUnit: "Maund",
    kgUnit: "kg",
    quickDemosLabel: "Quick Scenario Presets",
    submitLabel: "Analyze Fair Price",
    submittingLabel: "Analyzing market spread...",
    emptyBadge: "MARKET INTELLIGENCE",
    emptyTitle: "Farm-Gate Fairness & Syndicate Margin Audit",
    emptySubtitle:
      "Benchmark middleman quotes against Dhaka Karwan Bazar retail rates and district transport costs.",
    emptyGapTitle: "৳10 Farmer vs ৳50 Retail",
    emptyFarmerLabel: "Farmer (20%)",
    emptyTransportLabel: "Transport (9%)",
    emptySyndicateLabel: "Syndicate Margin (71%)",
    emptyInstruction:
      "Speak into the mic on the left, enter lot details, or select a quick scenario to run an audit.",
    errorTitle: "Analysis Failed",
    errorDismiss: "Dismiss",
    scoreLabel: "Fairness Index",
    potentialLossLabel: "Potential Lot Loss",
    noLossLabel: "Within Fair Range",
    perLotLabel: "Across full consignment",
    voiceBriefingTitle: "Voice Advisory Briefing",
    playVoice: "Play Briefing",
    stopVoice: "Stop",
    speechUnsupported: "Speech synthesis is unavailable in this browser.",
    waterfallTitle: "Retail Price Waterfall",
    retailBenchmarkLabel: "Est. Urban Retail",
    farmerShareLabel: "Farmer Offer",
    transportShareLabel: "Transport Cost",
    syndicateShareLabel: "Syndicate / Middleman Margin",
    fairRangeLabel: "Recommended Fair Farm-Gate Range",
    tipsTitle: "Negotiation Playbook",
    marketsTitle: "Alternative Channels",
    ticketTitle: "Direct-to-Buyer Listing Voucher",
    ticketBadge: "DIRECT-SELL TICKET",
    copyPost: "Copy Post",
    copiedPost: "Copied",
    shareWhatsapp: "Share on WhatsApp",
    statusLabels: {
      EXPLOITED: "EXPLOITED",
      LOW: "LOW OFFER",
      FAIR: "FAIR PRICE",
    },
  },
};

const STATUS_STYLE_MAP: Record<
  FairnessStatus,
  {
    color: string;
    badgeBg: string;
    badgeBorder: string;
    badgeText: string;
  }
> = {
  EXPLOITED: {
    color: "#B91C1C",
    badgeBg: "bg-[#FEF2F2]",
    badgeBorder: "border-[#B91C1C]/30",
    badgeText: "text-[#B91C1C]",
  },
  LOW: {
    color: "#B45309",
    badgeBg: "bg-[#FFFBEB]",
    badgeBorder: "border-[#B45309]/30",
    badgeText: "text-[#B45309]",
  },
  FAIR: {
    color: "#0D3B26",
    badgeBg: "bg-[#ECFDF5]",
    badgeBorder: "border-[#0D3B26]/25",
    badgeText: "text-[#0D3B26]",
  },
};

function formatLocalizedNumber(
  value: number,
  language: LanguageCode,
  maxFractionDigits = 0
): string {
  const safeValue = Number.isFinite(value) ? value : 0;
  return safeValue.toLocaleString(language === "bn" ? "bn-BD" : "en-US", {
    maximumFractionDigits: maxFractionDigits,
  });
}

function getSpeechErrorMessage(errorCode: string, language: LanguageCode): string {
  if (language === "bn") {
    switch (errorCode) {
      case "not-allowed":
      case "service-not-allowed":
        return "মাইক্রোফোন ব্যবহারের অনুমতি পাওয়া যায়নি। ব্রাউজার সেটিংস থেকে অনুমতি দিন।";
      case "no-speech":
        return "কোনো কথা শনাক্ত হয়নি। আবার চেষ্টা করুন।";
      case "network":
        return "নেটওয়ার্ক সমস্যার কারণে ভয়েস শনাক্ত করা যায়নি।";
      default:
        return "ভয়েস ইনপুট চালু করা যায়নি। ফর্ম ব্যবহার করে তথ্য দিন।";
    }
  }

  switch (errorCode) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone permission denied. Allow microphone access in browser settings.";
    case "no-speech":
      return "No speech detected. Please speak clearly and try again.";
    case "network":
      return "Network error while transcribing speech.";
    default:
      return "Unable to capture voice input. Please use the form below.";
  }
}

export default function NajorDamDashboardPage() {
  const [language, setLanguage] = useState<LanguageCode>("bn");
  const [selectedCropId, setSelectedCropId] = useState<string>(BD_CROPS[0].id);
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>(
    BD_DISTRICTS[0].id
  );
  const [offeredPriceInput, setOfferedPriceInput] = useState<string>("10");
  const [quantityMaundInput, setQuantityMaundInput] = useState<string>("30");
  const [voiceTranscript, setVoiceTranscript] = useState<string>("");

  const [isListening, setIsListening] = useState<boolean>(false);
  const [speechRecognitionSupported, setSpeechRecognitionSupported] =
    useState<boolean>(true);
  const [speechSynthesisSupported, setSpeechSynthesisSupported] =
    useState<boolean>(true);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [result, setResult] = useState<MarketAnalysisResult | null>(null);

  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [copiedTicket, setCopiedTicket] = useState<boolean>(false);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const latestTranscriptRef = useRef<string>("");
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const copy = UI_COPY[language];

  const numericPrice = Number.parseFloat(offeredPriceInput);
  const safeOfferedPrice =
    Number.isFinite(numericPrice) && numericPrice > 0 ? numericPrice : 0;

  const numericMaund = Number.parseFloat(quantityMaundInput);
  const safeQuantityMaund =
    Number.isFinite(numericMaund) && numericMaund > 0 ? numericMaund : 0;
  const totalKg = safeQuantityMaund * KG_PER_MAUND;

  const latestInputRef = useRef({
    language,
    selectedCropId,
    selectedDistrictId,
    safeOfferedPrice,
    safeQuantityMaund,
  });

  latestInputRef.current = {
    language,
    selectedCropId,
    selectedDistrictId,
    safeOfferedPrice,
    safeQuantityMaund,
  };

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = language;
    }
  }, [language]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRecognitionCtor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    setSpeechRecognitionSupported(Boolean(SpeechRecognitionCtor));
    setSpeechSynthesisSupported("speechSynthesis" in window);

    return () => {
      recognitionRef.current?.abort();
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const stopSpeechPlayback = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const runAnalysis = useCallback(
    async (overrides?: {
      cropId?: string;
      districtId?: string;
      offeredPricePerKg?: number;
      quantityMaund?: number;
      voiceTranscript?: string;
      language?: LanguageCode;
    }) => {
      stopSpeechPlayback();
      setApiError(null);
      setCopiedTicket(false);

      const current = latestInputRef.current;
      const activeLang = overrides?.language ?? current.language;
      const cropId = overrides?.cropId ?? current.selectedCropId;
      const districtId = overrides?.districtId ?? current.selectedDistrictId;
      const offeredPrice =
        overrides?.offeredPricePerKg ?? current.safeOfferedPrice;
      const quantityMaund =
        overrides?.quantityMaund ?? current.safeQuantityMaund;
      const transcript = (overrides?.voiceTranscript ?? voiceTranscript).trim();

      const cropObj = BD_CROPS.find((c) => c.id === cropId) ?? BD_CROPS[0];
      const districtObj =
        BD_DISTRICTS.find((d) => d.id === districtId) ?? BD_DISTRICTS[0];

      const payload: AnalyzeRequestPayload = {
        crop: activeLang === "bn" ? cropObj.nameBn : cropObj.nameEn,
        district: activeLang === "bn" ? districtObj.nameBn : districtObj.nameEn,
        offeredPricePerKg: offeredPrice,
        quantityMaund,
        language: activeLang,
      };

      if (transcript.length > 0) {
        payload.voiceTranscript = transcript;
      }

      setIsLoading(true);
      try {
        const response = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const data = (await response.json()) as
          | MarketAnalysisResult
          | { error?: string };

        if (!response.ok || "error" in data) {
          const message =
            "error" in data && typeof data.error === "string"
              ? data.error
              : activeLang === "bn"
                ? "সার্ভার থেকে বিশ্লেষণ পাওয়া যায়নি।"
                : "Failed to retrieve market analysis.";
          setApiError(message);
          return;
        }

        setResult(data as MarketAnalysisResult);
      } catch (err: unknown) {
        const fallbackMsg =
          err instanceof Error && err.message
            ? err.message
            : activeLang === "bn"
              ? "নেটওয়ার্ক সংযোগে সমস্যা হয়েছে।"
              : "Network error while contacting analysis service.";
        setApiError(fallbackMsg);
      } finally {
        setIsLoading(false);
      }
    },
    [stopSpeechPlayback, voiceTranscript]
  );

  const handleToggleListening = useCallback(() => {
    if (typeof window === "undefined") return;
    setVoiceError(null);

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    stopSpeechPlayback();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRecognitionCtor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition as SpeechRecognitionConstructor | undefined;

    if (!SpeechRecognitionCtor) {
      setSpeechRecognitionSupported(false);
      setVoiceError(UI_COPY[latestInputRef.current.language].voiceUnsupported);
      return;
    }

    try {
      const recognition: SpeechRecognitionInstance = new SpeechRecognitionCtor();
      recognition.lang =
        latestInputRef.current.language === "bn" ? "bn-BD" : "en-US";
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      latestTranscriptRef.current = "";

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        const chunks: string[] = [];
        for (let i = 0; i < event.results.length; i += 1) {
          const item = event.results[i]?.[0];
          if (item && typeof item.transcript === "string") {
            chunks.push(item.transcript);
          }
        }
        const combined = chunks.join(" ").trim();
        latestTranscriptRef.current = combined;
        setVoiceTranscript(combined);
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        setIsListening(false);
        setVoiceError(
          getSpeechErrorMessage(event.error, latestInputRef.current.language)
        );
      };

      recognition.onend = () => {
        setIsListening(false);
        const captured = latestTranscriptRef.current.trim();
        if (captured.length > 0) {
          void runAnalysis({ voiceTranscript: captured });
        }
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceError(UI_COPY[latestInputRef.current.language].voiceUnsupported);
    }
  }, [isListening, runAnalysis, stopSpeechPlayback]);

  const handleLanguageChange = (nextLang: LanguageCode) => {
    if (nextLang === language) return;
    stopSpeechPlayback();
    if (isListening) {
      recognitionRef.current?.abort();
      setIsListening(false);
    }
    setVoiceError(null);
    setLanguage(nextLang);
  };

  const handleManualFieldChange = (updater: () => void) => {
    updater();
    if (voiceTranscript.length > 0) {
      setVoiceTranscript("");
    }
  };

  const handleDemoPreset = (preset: DemoPreset) => {
    setSelectedCropId(preset.cropId);
    setSelectedDistrictId(preset.districtId);
    setOfferedPriceInput(String(preset.offeredPricePerKg));
    setQuantityMaundInput(String(preset.quantityMaund));
    setVoiceTranscript("");
    setVoiceError(null);

    void runAnalysis({
      cropId: preset.cropId,
      districtId: preset.districtId,
      offeredPricePerKg: preset.offeredPricePerKg,
      quantityMaund: preset.quantityMaund,
      voiceTranscript: "",
    });
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void runAnalysis();
  };

  const handleToggleSpeechBriefing = () => {
    if (
      typeof window === "undefined" ||
      !("speechSynthesis" in window) ||
      !result?.voiceSummary
    ) {
      return;
    }

    if (isSpeaking) {
      stopSpeechPlayback();
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(result.voiceSummary);
    utterance.lang = language === "bn" ? "bn-BD" : "en-US";
    utterance.rate = 0.96;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleCopyTicket = async () => {
    if (!result?.directSellCaption) return;
    try {
      await navigator.clipboard.writeText(result.directSellCaption);
      setCopiedTicket(true);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopiedTicket(false);
      }, 2200);
    } catch {
      setCopiedTicket(false);
    }
  };

  const canSubmit =
    !isLoading &&
    (voiceTranscript.trim().length > 0 ||
      (safeOfferedPrice > 0 && safeQuantityMaund > 0));

  // Gauge arc geometry (180-degree semicircle inside viewBox="0 0 200 112")
  const gaugeRadius = 74;
  const gaugeCircumference = Math.PI * gaugeRadius;
  const clampedScore = result
    ? Math.min(100, Math.max(0, result.fairnessScore))
    : 0;
  const gaugeDashOffset =
    gaugeCircumference * (1 - clampedScore / 100);

  // Price waterfall normalized proportions
  const waterfallTotal = result
    ? Math.max(
        result.estimatedRetailPrice,
        result.offeredPricePerKg +
          result.transportCostPerKg +
          result.middlemanProfitPerKg,
        1
      )
    : 1;
  const farmerPct = result
    ? Math.round((result.offeredPricePerKg / waterfallTotal) * 100)
    : 0;
  const transportPct = result
    ? Math.round((result.transportCostPerKg / waterfallTotal) * 100)
    : 0;
  const syndicatePct = result
    ? Math.max(0, 100 - farmerPct - transportPct)
    : 0;

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#141615]">
      <style>{`
        @keyframes eqBarPulse {
          0%, 100% { transform: scaleY(0.28); }
          50% { transform: scaleY(1); }
        }
        .najordam-eq-active {
          animation: eqBarPulse 0.72s ease-in-out infinite;
          transform-origin: bottom;
        }
      `}</style>

      {/* 56px Minimalist Sticky Top Bar */}
      <header className="h-14 sticky top-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E5E4DF]">
        <div className="max-w-[1360px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {/* Geometric Ledger Mark SVG */}
            <div className="w-8 h-8 rounded-lg bg-[#0D3B26] flex items-center justify-center shrink-0">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <rect
                  x="4"
                  y="4"
                  width="16"
                  height="16"
                  rx="2"
                  stroke="#FAF9F6"
                  strokeWidth="1.75"
                />
                <path
                  d="M8 9H16M8 13H13M8 17H11"
                  stroke="#FAF9F6"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
                <circle cx="15.5" cy="15.5" r="1.5" fill="#FAF9F6" />
              </svg>
            </div>
            <div className="flex flex-col leading-none min-w-0">
              <span className="text-[15px] font-bold tracking-tight text-[#141615] truncate">
                {copy.brandTitle}
              </span>
              <span className="text-[10px] font-semibold tracking-[0.12em] uppercase text-[#5C615D] mt-0.5 truncate">
                {copy.brandSubtitle}
              </span>
            </div>
          </div>

          {/* Live Language Segmented Toggle */}
          <div
            role="group"
            aria-label="Language switch"
            className="inline-flex items-center rounded-full bg-[#EFECE5] p-0.5 border border-[#E5E4DF] shrink-0"
          >
            <button
              type="button"
              onClick={() => handleLanguageChange("bn")}
              aria-pressed={language === "bn"}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                language === "bn"
                  ? "bg-[#0D3B26] text-white shadow-sm"
                  : "text-[#5C615D] hover:text-[#141615]"
              }`}
            >
              বাংলা
            </button>
            <button
              type="button"
              onClick={() => handleLanguageChange("en")}
              aria-pressed={language === "en"}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                language === "en"
                  ? "bg-[#0D3B26] text-white shadow-sm"
                  : "text-[#5C615D] hover:text-[#141615]"
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </header>

      {/* 12-Column Asymmetric Workspace */}
      <main className="max-w-[1360px] mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT PANEL — Input Studio */}
        <section
          aria-label={copy.formTitle}
          className="lg:col-span-5 flex flex-col gap-4"
        >
          {/* Tactile Voice Command Module */}
          <div className="bg-[#FFFFFF] border border-[#E5E4DF] rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <span className="inline-block w-2 h-2 rounded-full bg-[#0D3B26]" />
                <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#5C615D]">
                  {copy.voiceModuleTitle}
                </h2>
              </div>
              <span className="text-[11px] font-medium text-[#5C615D] tabular-nums">
                {language === "bn" ? "bn-BD" : "en-US"}
              </span>
            </div>

            <div className="flex items-center gap-4">
              {/* Circular Mic Trigger with subtle ping ring */}
              <div className="relative flex items-center justify-center shrink-0">
                {isListening && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-[#B91C1C]/20 animate-ping"
                  />
                )}
                <button
                  type="button"
                  onClick={handleToggleListening}
                  disabled={!speechRecognitionSupported}
                  aria-label={
                    isListening ? copy.voiceListening : copy.voiceTapToSpeak
                  }
                  className={`relative z-10 w-12 h-12 rounded-full flex items-center justify-center border transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    isListening
                      ? "bg-[#B91C1C] border-[#B91C1C] text-white"
                      : "bg-[#0D3B26] border-[#0D3B26] text-white hover:bg-[#09291a]"
                  }`}
                >
                  {isListening ? (
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <rect x="6" y="6" width="12" height="12" rx="2" />
                    </svg>
                  ) : (
                    <svg
                      width="19"
                      height="19"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="9" y="2" width="6" height="12" rx="3" />
                      <path d="M5 10v2a7 7 0 0 0 14 0v-2" />
                      <line x1="12" y1="19" x2="12" y2="22" />
                      <line x1="8" y1="22" x2="16" y2="22" />
                    </svg>
                  )}
                </button>
              </div>

              <div className="min-w-0 flex-1">
                <p
                  className={`text-sm font-semibold ${
                    isListening ? "text-[#B91C1C]" : "text-[#141615]"
                  }`}
                >
                  {isListening ? copy.voiceListening : copy.voiceTapToSpeak}
                </p>
                <p className="text-xs text-[#5C615D] mt-0.5 leading-relaxed">
                  {copy.voiceHint}
                </p>
              </div>
            </div>

            {!speechRecognitionSupported && (
              <p className="mt-3 text-xs text-[#B45309] bg-[#FFFBEB] border border-[#B45309]/25 rounded-lg px-3 py-2">
                {copy.voiceUnsupported}
              </p>
            )}

            {voiceError && (
              <p className="mt-3 text-xs text-[#B91C1C] bg-[#FEF2F2] border border-[#B91C1C]/25 rounded-lg px-3 py-2">
                {voiceError}
              </p>
            )}

            <div className="mt-3.5">
              <textarea
                rows={2}
                value={voiceTranscript}
                onChange={(e) => setVoiceTranscript(e.target.value)}
                placeholder={copy.voicePlaceholder}
                aria-label={copy.voiceModuleTitle}
                className="w-full rounded-lg border border-[#E5E4DF] bg-[#FAF9F6] px-3 py-2 text-sm text-[#141615] placeholder:text-[#8A8E8A] focus:outline-none focus:border-[#0D3B26] resize-none"
              />
              {voiceTranscript.trim().length > 0 && (
                <div className="mt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setVoiceTranscript("");
                      latestTranscriptRef.current = "";
                    }}
                    className="px-2.5 py-1 text-xs font-medium text-[#5C615D] hover:text-[#141615] border border-[#E5E4DF] rounded-md bg-white cursor-pointer"
                  >
                    {copy.voiceClear}
                  </button>
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => void runAnalysis()}
                    className="px-3 py-1 text-xs font-semibold text-[#0D3B26] border border-[#0D3B26]/30 bg-[#ECFDF5] hover:bg-[#D1FAE5]/60 rounded-md cursor-pointer disabled:opacity-50"
                  >
                    {copy.voiceAnalyzeNow}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Clean Precision Form */}
          <form
            onSubmit={handleFormSubmit}
            className="bg-[#FFFFFF] border border-[#E5E4DF] rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex flex-col gap-4"
          >
            <div className="flex items-center justify-between border-b border-[#EFECE5] pb-3">
              <h1 className="text-sm font-bold tracking-tight text-[#141615]">
                {copy.formTitle}
              </h1>
              <span className="text-[11px] font-medium text-[#5C615D] tabular-nums">
                1 {copy.maundUnit} = {formatLocalizedNumber(KG_PER_MAUND, language)}{" "}
                {copy.kgUnit}
              </span>
            </div>

            {/* Crop Select */}
            <div>
              <label
                htmlFor="crop-select"
                className="block text-xs font-semibold text-[#141615] mb-1.5"
              >
                {copy.cropLabel}
              </label>
              <select
                id="crop-select"
                value={selectedCropId}
                onChange={(e) =>
                  handleManualFieldChange(() => setSelectedCropId(e.target.value))
                }
                className="w-full h-10 rounded-lg border border-[#E5E4DF] bg-[#FAF9F6] px-3 text-sm font-medium text-[#141615] focus:outline-none focus:border-[#0D3B26] tabular-nums"
              >
                {BD_CROPS.map((crop) => {
                  const cropName = language === "bn" ? crop.nameBn : crop.nameEn;
                  const retailFormatted = formatLocalizedNumber(
                    crop.dhakaRetailPrice,
                    language
                  );
                  return (
                    <option key={crop.id} value={crop.id}>
                      {cropName} — {copy.retailRefPrefix} ৳{retailFormatted}/
                      {copy.kgUnit}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* District Select */}
            <div>
              <label
                htmlFor="district-select"
                className="block text-xs font-semibold text-[#141615] mb-1.5"
              >
                {copy.districtLabel}
              </label>
              <select
                id="district-select"
                value={selectedDistrictId}
                onChange={(e) =>
                  handleManualFieldChange(() =>
                    setSelectedDistrictId(e.target.value)
                  )
                }
                className="w-full h-10 rounded-lg border border-[#E5E4DF] bg-[#FAF9F6] px-3 text-sm font-medium text-[#141615] focus:outline-none focus:border-[#0D3B26]"
              >
                {BD_DISTRICTS.map((district) => (
                  <option key={district.id} value={district.id}>
                    {language === "bn" ? district.nameBn : district.nameEn}
                  </option>
                ))}
              </select>
            </div>

            {/* Offered Price & Quantity Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="offered-price-input"
                  className="block text-xs font-semibold text-[#141615] mb-1.5"
                >
                  {copy.priceLabel} ({copy.priceUnit})
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#5C615D]">
                    ৳
                  </span>
                  <input
                    id="offered-price-input"
                    type="number"
                    min="0"
                    step="0.5"
                    inputMode="decimal"
                    value={offeredPriceInput}
                    onChange={(e) =>
                      handleManualFieldChange(() =>
                        setOfferedPriceInput(e.target.value)
                      )
                    }
                    className="w-full h-10 rounded-lg border border-[#E5E4DF] bg-[#FAF9F6] pl-7 pr-3 text-sm font-semibold text-[#141615] tabular-nums focus:outline-none focus:border-[#0D3B26]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="quantity-maund-input"
                    className="block text-xs font-semibold text-[#141615]"
                  >
                    {copy.quantityLabel} ({copy.maundUnit})
                  </label>
                  <span className="text-[11px] font-semibold text-[#0D3B26] tabular-nums">
                    = {formatLocalizedNumber(totalKg, language)} {copy.kgUnit}
                  </span>
                </div>
                <input
                  id="quantity-maund-input"
                  type="number"
                  min="0"
                  step="0.5"
                  inputMode="decimal"
                  value={quantityMaundInput}
                  onChange={(e) =>
                    handleManualFieldChange(() =>
                      setQuantityMaundInput(e.target.value)
                    )
                  }
                  className="w-full h-10 rounded-lg border border-[#E5E4DF] bg-[#FAF9F6] px-3 text-sm font-semibold text-[#141615] tabular-nums focus:outline-none focus:border-[#0D3B26]"
                />
              </div>
            </div>

            {/* Quick Demo Chips */}
            <div className="pt-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5C615D] mb-2">
                {copy.quickDemosLabel}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {DEMO_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleDemoPreset(preset)}
                    className="px-2.5 py-1.5 rounded-full text-xs font-medium border border-[#E5E4DF] bg-[#FAF9F6] text-[#141615] hover:border-[#0D3B26] hover:bg-[#ECFDF5]/60 transition-colors tabular-nums cursor-pointer disabled:opacity-50"
                  >
                    {language === "bn" ? preset.labelBn : preset.labelEn}
                  </button>
                ))}
              </div>
            </div>

            {/* Primary Submit Button */}
            <button
              type="submit"
              disabled={!canSubmit}
              className="mt-1 w-full h-11 rounded-lg bg-[#0D3B26] hover:bg-[#09291a] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <svg
                    className="animate-spin h-4 w-4 text-white"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="9"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      className="opacity-25"
                    />
                    <path
                      d="M21 12a9 9 0 0 0-9-9"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span>{copy.submittingLabel}</span>
                </>
              ) : (
                <>
                  <span>{copy.submitLabel}</span>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </>
              )}
            </button>
          </form>
        </section>

        {/* RIGHT PANEL — Intelligence Dashboard */}
        <section
          aria-label={copy.emptyBadge}
          className="lg:col-span-7 flex flex-col gap-4"
        >
          {/* Error State */}
          {apiError && (
            <div
              role="alert"
              className="bg-[#FFFFFF] border border-[#B91C1C] rounded-xl p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#FEF2F2] border border-[#B91C1C]/25 flex items-center justify-center text-[#B91C1C] shrink-0 mt-0.5">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#B91C1C]">
                    {copy.errorTitle}
                  </h3>
                  <p className="text-xs text-[#141615] mt-1 leading-relaxed">
                    {apiError}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setApiError(null)}
                className="text-xs font-semibold text-[#5C615D] hover:text-[#141615] px-2 py-1 rounded border border-[#E5E4DF] cursor-pointer shrink-0"
              >
                {copy.errorDismiss}
              </button>
            </div>
          )}

          {/* Loading State */}
          {isLoading && (
            <div className="flex flex-col gap-4 animate-pulse">
              <div className="bg-[#FFFFFF] border border-[#E5E4DF] rounded-xl p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                <div className="sm:col-span-5 flex flex-col items-center">
                  <div className="w-40 h-20 rounded-t-full bg-[#EFECE5]" />
                  <div className="h-4 w-24 bg-[#EFECE5] rounded mt-3" />
                </div>
                <div className="sm:col-span-7 flex flex-col gap-3">
                  <div className="h-5 w-28 bg-[#EFECE5] rounded-full" />
                  <div className="h-6 w-3/4 bg-[#EFECE5] rounded" />
                  <div className="h-12 w-48 bg-[#EFECE5] rounded-lg" />
                </div>
              </div>

              <div className="bg-[#FFFFFF] border border-[#E5E4DF] rounded-xl p-4 h-20" />
              <div className="bg-[#FFFFFF] border border-[#E5E4DF] rounded-xl p-5 h-44" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#FFFFFF] border border-[#E5E4DF] rounded-xl p-5 h-40" />
                <div className="bg-[#FFFFFF] border border-[#E5E4DF] rounded-xl p-5 h-40" />
              </div>
            </div>
          )}

          {/* Empty State */}
          {!isLoading && !result && (
            <div className="bg-[#FFFFFF] border border-[#E5E4DF] rounded-xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
              <div className="flex items-center justify-between gap-2 border-b border-[#EFECE5] pb-3.5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0D3B26]">
                  {copy.emptyBadge}
                </span>
                <span className="text-xs font-semibold text-[#5C615D] tabular-nums">
                  {copy.emptyGapTitle}
                </span>
              </div>

              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[#141615] mt-4">
                {copy.emptyTitle}
              </h2>
              <p className="text-sm text-[#5C615D] mt-1.5 leading-relaxed">
                {copy.emptySubtitle}
              </p>

              {/* Architectural Horizontal Bar Preview */}
              <div className="mt-6 rounded-xl border border-[#E5E4DF] bg-[#FAF9F6] p-4">
                <div className="flex items-baseline justify-between mb-2.5">
                  <span className="text-xs font-semibold text-[#141615]">
                    {copy.emptyGapTitle}
                  </span>
                  <span className="text-xs font-semibold text-[#5C615D] tabular-nums">
                    {language === "bn" ? "৳৫০/কেজি খুচরা" : "৳50/kg Retail"}
                  </span>
                </div>

                <div className="h-4 w-full rounded-md overflow-hidden flex border border-[#E5E4DF]">
                  <div
                    style={{ width: "20%" }}
                    className="bg-[#0D3B26] h-full"
                    title={copy.emptyFarmerLabel}
                  />
                  <div
                    style={{ width: "9%" }}
                    className="bg-[#B45309] h-full border-l border-[#FAF9F6]"
                    title={copy.emptyTransportLabel}
                  />
                  <div
                    style={{ width: "71%" }}
                    className="bg-[#B91C1C] h-full border-l border-[#FAF9F6]"
                    title={copy.emptySyndicateLabel}
                  />
                </div>

                <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs tabular-nums">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-[2px] bg-[#0D3B26] shrink-0" />
                    <span className="text-[#141615] font-medium">
                      {copy.emptyFarmerLabel}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-[2px] bg-[#B45309] shrink-0" />
                    <span className="text-[#141615] font-medium">
                      {copy.emptyTransportLabel}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-[2px] bg-[#B91C1C] shrink-0" />
                    <span className="text-[#141615] font-medium">
                      {copy.emptySyndicateLabel}
                    </span>
                  </div>
                </div>
              </div>

              <p className="mt-4 text-xs text-[#5C615D] leading-relaxed">
                {copy.emptyInstruction}
              </p>
            </div>
          )}

          {/* Results View (Asymmetric Bento Grid) */}
          {!isLoading && result && (
            <div className="flex flex-col gap-4">
              {/* Card A: Verdict & Semicircular SVG Gauge */}
              <article className="bg-[#FFFFFF] border border-[#E5E4DF] rounded-xl p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                <div className="sm:col-span-5 flex flex-col items-center justify-center border-b sm:border-b-0 sm:border-r border-[#EFECE5] pb-4 sm:pb-0 sm:pr-4">
                  <svg
                    viewBox="0 0 200 112"
                    className="w-48 h-auto overflow-visible"
                    role="img"
                    aria-label={`${copy.scoreLabel}: ${clampedScore}/100`}
                  >
                    <path
                      d="M 26 96 A 74 74 0 0 1 174 96"
                      fill="none"
                      stroke="#EFECE5"
                      strokeWidth="14"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 26 96 A 74 74 0 0 1 174 96"
                      fill="none"
                      stroke={STATUS_STYLE_MAP[result.fairnessStatus].color}
                      strokeWidth="14"
                      strokeLinecap="round"
                      strokeDasharray={gaugeCircumference}
                      strokeDashoffset={gaugeDashOffset}
                      style={{ transition: "stroke-dashoffset 450ms ease-out" }}
                    />
                    <text
                      x="100"
                      y="78"
                      textAnchor="middle"
                      className="fill-[#141615] text-[30px] font-bold tabular-nums"
                    >
                      {formatLocalizedNumber(clampedScore, language)}
                    </text>
                    <text
                      x="100"
                      y="98"
                      textAnchor="middle"
                      className="fill-[#5C615D] text-[10px] font-semibold uppercase tracking-[0.08em]"
                    >
                      / {formatLocalizedNumber(100, language)} · {copy.scoreLabel}
                    </text>
                  </svg>
                </div>

                <div className="sm:col-span-7 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-[0.05em] border ${
                        STATUS_STYLE_MAP[result.fairnessStatus].badgeBg
                      } ${
                        STATUS_STYLE_MAP[result.fairnessStatus].badgeBorder
                      } ${STATUS_STYLE_MAP[result.fairnessStatus].badgeText}`}
                    >
                      {copy.statusLabels[result.fairnessStatus]}
                    </span>
                    <span className="text-xs font-semibold text-[#5C615D] px-2.5 py-0.5 rounded-full bg-[#FAF9F6] border border-[#E5E4DF]">
                      {result.detectedCrop}
                    </span>
                  </div>

                  <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#141615] leading-snug">
                    {result.verdictHeadline}
                  </h2>

                  <div className="rounded-lg bg-[#FAF9F6] border border-[#E5E4DF] px-3.5 py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5C615D]">
                        {copy.potentialLossLabel}
                      </p>
                      <p className="text-[11px] text-[#5C615D]">
                        {result.totalPotentialLossBDT > 0
                          ? copy.perLotLabel
                          : copy.noLossLabel}
                      </p>
                    </div>
                    <p
                      className={`text-xl sm:text-2xl font-bold tabular-nums ${
                        result.totalPotentialLossBDT > 0
                          ? "text-[#B91C1C]"
                          : "text-[#0D3B26]"
                      }`}
                    >
                      ৳{formatLocalizedNumber(result.totalPotentialLossBDT, language)}
                    </p>
                  </div>
                </div>
              </article>

              {/* Card B: Voice Briefing Bar */}
              <article className="bg-[#FFFFFF] border border-[#E5E4DF] rounded-xl p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex flex-col gap-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={handleToggleSpeechBriefing}
                      disabled={!speechSynthesisSupported}
                      className={`h-9 px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shrink-0 ${
                        isSpeaking
                          ? "bg-[#B91C1C] text-white hover:bg-[#991B1B]"
                          : "bg-[#0D3B26] text-white hover:bg-[#09291a]"
                      }`}
                    >
                      {isSpeaking ? (
                        <>
                          <svg
                            width="13"
                            height="13"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            aria-hidden="true"
                          >
                            <rect x="6" y="6" width="12" height="12" rx="1.5" />
                          </svg>
                          <span>{copy.stopVoice}</span>
                        </>
                      ) : (
                        <>
                          <svg
                            width="13"
                            height="13"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            aria-hidden="true"
                          >
                            <polygon points="6 4 20 12 6 20 6 4" />
                          </svg>
                          <span>{copy.playVoice}</span>
                        </>
                      )}
                    </button>

                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#141615] truncate">
                        {copy.voiceBriefingTitle}
                      </p>
                      {!speechSynthesisSupported && (
                        <p className="text-[11px] text-[#B45309]">
                          {copy.speechUnsupported}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Animated Equalizer Bars */}
                  <div
                    aria-hidden="true"
                    className="flex items-end gap-1 h-5 px-1 shrink-0"
                  >
                    {[0, 0.14, 0.28, 0.1, 0.22].map((delay, idx) => (
                      <span
                        key={idx}
                        className={`w-1 rounded-full ${
                          isSpeaking
                            ? "h-5 bg-[#0D3B26] najordam-eq-active"
                            : "h-2 bg-[#D6D4CD]"
                        }`}
                        style={
                          isSpeaking
                            ? { animationDelay: `${delay}s` }
                            : undefined
                        }
                      />
                    ))}
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-[#5C615D] leading-relaxed border-t border-[#EFECE5] pt-2.5">
                  {result.voiceSummary}
                </p>
              </article>

              {/* Card C: Price Waterfall Breakdown */}
              <article className="bg-[#FFFFFF] border border-[#E5E4DF] rounded-xl p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3.5">
                  <h3 className="text-sm font-bold tracking-tight text-[#141615]">
                    {copy.waterfallTitle}
                  </h3>
                  <span className="text-xs font-semibold text-[#5C615D] tabular-nums">
                    {copy.retailBenchmarkLabel}: ৳
                    {formatLocalizedNumber(result.estimatedRetailPrice, language, 2)}
                    /{copy.kgUnit}
                  </span>
                </div>

                {/* Stacked Horizontal Bar */}
                <div className="h-5 w-full rounded-lg overflow-hidden flex border border-[#E5E4DF] bg-[#FAF9F6]">
                  <div
                    style={{ width: `${farmerPct}%` }}
                    className="bg-[#0D3B26] h-full transition-all duration-300"
                    title={`${copy.farmerShareLabel}: ${farmerPct}%`}
                  />
                  <div
                    style={{ width: `${transportPct}%` }}
                    className="bg-[#B45309] h-full border-l border-white transition-all duration-300"
                    title={`${copy.transportShareLabel}: ${transportPct}%`}
                  />
                  <div
                    style={{ width: `${syndicatePct}%` }}
                    className="bg-[#B91C1C] h-full border-l border-white transition-all duration-300"
                    title={`${copy.syndicateShareLabel}: ${syndicatePct}%`}
                  />
                </div>

                {/* Exact Breakdown Legend */}
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-lg border border-[#EFECE5] bg-[#FAF9F6] p-3">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-[2px] bg-[#0D3B26] shrink-0" />
                      <span className="text-[11px] font-semibold text-[#5C615D]">
                        {copy.farmerShareLabel}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between tabular-nums">
                      <span className="text-base font-bold text-[#141615]">
                        ৳{formatLocalizedNumber(result.offeredPricePerKg, language, 2)}
                      </span>
                      <span className="text-xs font-semibold text-[#0D3B26]">
                        {formatLocalizedNumber(farmerPct, language)}%
                      </span>
                    </div>
                  </div>

                  <div className="rounded-lg border border-[#EFECE5] bg-[#FAF9F6] p-3">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-[2px] bg-[#B45309] shrink-0" />
                      <span className="text-[11px] font-semibold text-[#5C615D]">
                        {copy.transportShareLabel}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between tabular-nums">
                      <span className="text-base font-bold text-[#141615]">
                        ৳{formatLocalizedNumber(result.transportCostPerKg, language, 2)}
                      </span>
                      <span className="text-xs font-semibold text-[#B45309]">
                        {formatLocalizedNumber(transportPct, language)}%
                      </span>
                    </div>
                  </div>

                  <div className="rounded-lg border border-[#EFECE5] bg-[#FAF9F6] p-3">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-[2px] bg-[#B91C1C] shrink-0" />
                      <span className="text-[11px] font-semibold text-[#5C615D]">
                        {copy.syndicateShareLabel}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between tabular-nums">
                      <span className="text-base font-bold text-[#141615]">
                        ৳{formatLocalizedNumber(result.middlemanProfitPerKg, language, 2)}
                      </span>
                      <span className="text-xs font-semibold text-[#B91C1C]">
                        {formatLocalizedNumber(syndicatePct, language)}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Recommended Fair Price Range */}
                <div className="mt-3.5 rounded-lg border border-[#0D3B26]/20 bg-[#ECFDF5]/60 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0D3B26]">
                    {copy.fairRangeLabel}
                  </span>
                  <span className="text-sm font-bold text-[#0D3B26] tabular-nums">
                    ৳{formatLocalizedNumber(result.fairFarmerPriceMin, language, 2)} – ৳
                    {formatLocalizedNumber(result.fairFarmerPriceMax, language, 2)} /{" "}
                    {copy.kgUnit}
                  </span>
                </div>
              </article>

              {/* Card D: Negotiation & Better Markets */}
              <article className="bg-[#FFFFFF] border border-[#E5E4DF] rounded-xl p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#5C615D] mb-3">
                    {copy.tipsTitle}
                  </h3>
                  <ol className="flex flex-col gap-2.5">
                    {result.negotiationTips.map((tip, index) => (
                      <li
                        key={index}
                        className="flex items-start gap-2.5 text-xs sm:text-[13px] text-[#141615] leading-relaxed"
                      >
                        <span className="text-[11px] font-bold text-[#0D3B26] bg-[#ECFDF5] border border-[#0D3B26]/20 rounded px-1.5 py-0.5 tabular-nums shrink-0 mt-0.5">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="border-t md:border-t-0 md:border-l border-[#EFECE5] pt-4 md:pt-0 md:pl-5">
                  <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#5C615D] mb-3">
                    {copy.marketsTitle}
                  </h3>
                  <ul className="flex flex-col gap-2.5">
                    {result.alternativeMarkets.map((market, index) => (
                      <li
                        key={index}
                        className="flex items-start gap-2.5 rounded-lg border border-[#EFECE5] bg-[#FAF9F6] px-3 py-2 text-xs sm:text-[13px] font-medium text-[#141615] leading-snug"
                      >
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#0D3B26"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="shrink-0 mt-0.5"
                          aria-hidden="true"
                        >
                          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                          <circle cx="12" cy="10" r="3" />
                        </svg>
                        <span>{market}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>

              {/* Card E: Direct-Sell Ticket Card */}
              <article className="border border-dashed border-[#C7C5BE] bg-[#FFFFFF] rounded-xl p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#0D3B26"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M4 7V4h16v3" />
                      <path d="M4 17v3h16v-3" />
                      <rect x="4" y="7" width="16" height="10" rx="1" />
                    </svg>
                    <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#141615]">
                      {copy.ticketTitle}
                    </h3>
                  </div>
                  <span className="text-[10px] font-semibold tracking-[0.1em] uppercase px-2 py-0.5 rounded bg-[#FAF9F6] border border-[#E5E4DF] text-[#5C615D]">
                    {copy.ticketBadge}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-[#141615] bg-[#FAF9F6] border border-[#EFECE5] rounded-lg p-3.5 leading-relaxed whitespace-pre-line">
                  {result.directSellCaption}
                </p>

                <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleCopyTicket()}
                    className="h-9 px-3.5 rounded-lg border border-[#E5E4DF] bg-[#FFFFFF] hover:bg-[#FAF9F6] text-xs font-semibold text-[#141615] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {copiedTicket ? (
                      <>
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#0D3B26"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                        <span className="text-[#0D3B26]">{copy.copiedPost}</span>
                      </>
                    ) : (
                      <>
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <rect x="9" y="9" width="13" height="13" rx="2" />
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                        </svg>
                        <span>{copy.copyPost}</span>
                      </>
                    )}
                  </button>

                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      result.directSellCaption
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-9 px-3.5 rounded-lg bg-[#0D3B26] hover:bg-[#09291a] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                      <polyline points="16 6 12 2 8 6" />
                      <line x1="12" y1="2" x2="12" y2="15" />
                    </svg>
                    <span>{copy.shareWhatsapp}</span>
                  </a>
                </div>
              </article>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
