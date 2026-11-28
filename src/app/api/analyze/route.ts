import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import {
  BD_CROPS,
  BD_DISTRICTS,
  KG_PER_MAUND,
  type AnalyzeRequestPayload,
  type FairnessStatus,
  type MarketAnalysisResult,
} from "@/lib/bdMarketData";

const GEMINI_MODEL = "gemini-3.8-flash";

const VALID_FAIRNESS_STATUSES: ReadonlySet<FairnessStatus> = new Set([
  "EXPLOITED",
  "LOW",
  "FAIR",
]);

const DEFAULT_TIPS_BN: readonly string[] = [
  "বিক্রির আগে নিকটস্থ পাইকারি বাজার বা কারওয়ান বাজারের আজকের দর যাচাই করে নিন।",
  "একজন ফড়িয়ার দরে রাজি না হয়ে অন্তত ২-৩ জন আড়তদার বা ক্রেতার কাছ থেকে দর নিন।",
  "ভালো মানের ফসল আলাদা গ্রেডিং করে বিক্রি করলে কেজি প্রতি ভালো দাম পাওয়া যায়।",
];

const DEFAULT_TIPS_EN: readonly string[] = [
  "Verify today's wholesale rates at Karwan Bazar or your nearest district hub before agreeing to a price.",
  "Compare offers from at least 2-3 aratdars or direct buyers instead of accepting the first middleman quote.",
  "Grade and sort top-quality produce separately to command a higher per-kg farm-gate price.",
];

const DEFAULT_MARKETS_BN: readonly string[] = [
  "কারওয়ান বাজার পাইকারি আড়ত, ঢাকা",
  "যাত্রাবাড়ী বা শ্যামবাজার পাইকারি বাজার",
  "উপজেলা কৃষক বাজার / সরাসরি সুপারশপ সরবরাহ চ্যানেল",
];

const DEFAULT_MARKETS_EN: readonly string[] = [
  "Karwan Bazar Wholesale Market, Dhaka",
  "Jatrabari / Shyambazar Wholesale Hub",
  "Upazila Farmers' Market / Direct Retail Procurement",
];

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  if (typeof error === "string" && error.trim().length > 0) {
    return error;
  }
  return "An unexpected error occurred while analyzing market prices.";
}

function stripMarkdownCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : trimmed;
}

function toNonNegativeNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.max(0, Math.round(value * 100) / 100);
  }
  return Math.max(0, fallback);
}

function clampFairnessScore(value: unknown, fallback = 50): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.min(100, Math.max(0, Math.round(value)));
  }
  return fallback;
}

function normalizeFairnessStatus(
  value: unknown,
  fairnessScore: number
): FairnessStatus {
  if (
    typeof value === "string" &&
    VALID_FAIRNESS_STATUSES.has(value as FairnessStatus)
  ) {
    return value as FairnessStatus;
  }
  if (fairnessScore < 45) return "EXPLOITED";
  if (fairnessScore < 70) return "LOW";
  return "FAIR";
}

function normalizeString(value: unknown, fallback: string): string {
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }
  return fallback;
}

function normalizeStringArray(
  value: unknown,
  minItems: number,
  maxItems: number,
  fallbacks: readonly string[]
): string[] {
  const cleaned = Array.isArray(value)
    ? value
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter((item) => item.length > 0)
    : [];

  const result = cleaned.slice(0, maxItems);
  for (const fallback of fallbacks) {
    if (result.length >= minItems) {
      break;
    }
    if (!result.includes(fallback)) {
      result.push(fallback);
    }
  }
  return result.slice(0, maxItems);
}

function buildAnalysisPrompt(params: {
  voiceTranscript: string;
  crop: string;
  district: string;
  offeredPricePerKg: number;
  quantityMaund: number;
  language: "bn" | "en";
}): string {
  const {
    voiceTranscript,
    crop,
    district,
    offeredPricePerKg,
    quantityMaund,
    language,
  } = params;

  const languageInstruction =
    language === "bn"
      ? [
          `LANGUAGE REQUIREMENT ("bn"):`,
          `Write "detectedCrop", "verdictHeadline", "negotiationTips" (exactly 3 sharp practical tips), "alternativeMarkets" (2-3 better Bangladeshi markets/channels), "directSellCaption" (ready-to-share Facebook/WhatsApp listing text including price, quantity in maund and kg, and district), and "voiceSummary" (warm, clear 2-3 sentence spoken advice for the farmer) in natural, respectful Bangladeshi Bangla.`,
        ].join("\n")
      : [
          `LANGUAGE REQUIREMENT ("en"):`,
          `Write "detectedCrop", "verdictHeadline", "negotiationTips" (exactly 3 sharp practical tips), "alternativeMarkets" (2-3 better Bangladeshi markets/channels), "directSellCaption" (ready-to-share Facebook/WhatsApp listing text including price, quantity in maund and kg, and district), and "voiceSummary" (warm, clear 2-3 sentence spoken advice for the farmer) in crisp English.`,
        ].join("\n");

  return [
    `You are KrishiFair BD, an expert agricultural market analyst helping Bangladeshi farmers detect middleman (faria/aratdar) exploitation and negotiate fair farm-gate prices.`,
    ``,
    `BANGLADESH MARKET UNITS & BENCHMARK DATA:`,
    `- Standard unit conversion: 1 Maund = ${KG_PER_MAUND} kg.`,
    `- Reference crops (Karwan Bazar retail, wholesale, transport, and fair farm-gate ranges in BDT/kg):`,
    JSON.stringify(BD_CROPS, null, 2),
    `- Reference Bangladesh districts and logistics context:`,
    JSON.stringify(BD_DISTRICTS, null, 2),
    ``,
    `INPUT RECEIVED FROM FARMER:`,
    `- voiceTranscript: ${voiceTranscript ? JSON.stringify(voiceTranscript) : "None"}`,
    `- form.crop: ${crop ? JSON.stringify(crop) : "Not provided"}`,
    `- form.district: ${district ? JSON.stringify(district) : "Not provided"}`,
    `- form.offeredPricePerKg: ${offeredPricePerKg > 0 ? offeredPricePerKg : "Not provided"}`,
    `- form.quantityMaund: ${quantityMaund > 0 ? quantityMaund : "Not provided"}`,
    `- targetLanguage: ${language}`,
    ``,
    `EXTRACTION & CALCULATION RULES:`,
    `1. If "voiceTranscript" is non-empty, extract the crop, district, offeredPricePerKg, and quantityMaund from the Bangla or English transcript. Convert prices spoken per maund into per-kg by dividing by ${KG_PER_MAUND}; if a total lot price is spoken, divide by total kg. Convert quantities spoken in kg into maund by dividing by ${KG_PER_MAUND}. Fall back to the form fields above for any missing details.`,
    `2. Ground your price evaluation against BD_CROPS and BD_DISTRICTS. If a crop or district is outside the reference list, use realistic current Bangladesh wholesale/retail benchmarks and regional transport costs.`,
    `3. Set "offeredPricePerKg" to the resolved per-kg offer in BDT, "estimatedRetailPrice" to the expected urban retail price (e.g. Karwan Bazar/Dhaka retail in BDT/kg), "fairFarmerPriceMin" and "fairFarmerPriceMax" to the realistic fair farm-gate range in BDT/kg, "transportCostPerKg" to realistic district-to-hub transport cost in BDT/kg, and "middlemanProfitPerKg" to the estimated middleman margin after transport.`,
    `4. Calculate "totalPotentialLossBDT" across the farmer's full quantity (quantityMaund * ${KG_PER_MAUND} kg) compared to a fair farm-gate price (0 if the offer is already fair or above fair range).`,
    `5. Assign "fairnessScore" from 0 to 100 and "fairnessStatus" as:`,
    `   - "EXPLOITED" when severely below fair farmer price (typically score 0-44)`,
    `   - "LOW" when moderately below fair farmer price (typically score 45-69)`,
    `   - "FAIR" when within or above the fair farmer price range (typically score 70-100)`,
    `6. Provide exactly 3 practical negotiation tips in "negotiationTips" and 2-3 specific Bangladeshi alternative markets/channels in "alternativeMarkets".`,
    ``,
    languageInstruction,
    ``,
    `Return ONLY valid JSON matching the enforced schema.`,
  ].join("\n");
}

function normalizeAnalysisResult(
  raw: unknown,
  fallbackCrop: string,
  fallbackOfferedPricePerKg: number,
  fallbackQuantityMaund: number,
  language: "bn" | "en"
): MarketAnalysisResult {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new Error("AI response JSON must be an object.");
  }

  const data = raw as Record<string, unknown>;

  const fairnessScore = clampFairnessScore(data.fairnessScore);
  const fairnessStatus = normalizeFairnessStatus(
    data.fairnessStatus,
    fairnessScore
  );

  const offeredPricePerKg = toNonNegativeNumber(
    data.offeredPricePerKg,
    fallbackOfferedPricePerKg
  );
  const estimatedRetailPrice = toNonNegativeNumber(data.estimatedRetailPrice, 0);
  const fairFarmerPriceMin = toNonNegativeNumber(data.fairFarmerPriceMin, 0);
  const fairFarmerPriceMax = Math.max(
    fairFarmerPriceMin,
    toNonNegativeNumber(data.fairFarmerPriceMax, fairFarmerPriceMin)
  );
  const transportCostPerKg = toNonNegativeNumber(data.transportCostPerKg, 0);
  const middlemanProfitPerKg = toNonNegativeNumber(data.middlemanProfitPerKg, 0);

  const computedFallbackLoss =
    fairFarmerPriceMin > offeredPricePerKg && fallbackQuantityMaund > 0
      ? (fairFarmerPriceMin - offeredPricePerKg) *
        fallbackQuantityMaund *
        KG_PER_MAUND
      : 0;
  const totalPotentialLossBDT = toNonNegativeNumber(
    data.totalPotentialLossBDT,
    computedFallbackLoss
  );

  const isBn = language === "bn";

  const detectedCrop = normalizeString(
    data.detectedCrop,
    fallbackCrop || (isBn ? "কৃষি ফসল" : "Agricultural Produce")
  );
  const verdictHeadline = normalizeString(
    data.verdictHeadline,
    isBn
      ? "বাজারদর অনুযায়ী প্রস্তাবিত মূল্য বিশ্লেষণ সম্পন্ন হয়েছে"
      : "Market price fairness analysis completed"
  );
  const negotiationTips = normalizeStringArray(
    data.negotiationTips,
    3,
    3,
    isBn ? DEFAULT_TIPS_BN : DEFAULT_TIPS_EN
  );
  const alternativeMarkets = normalizeStringArray(
    data.alternativeMarkets,
    2,
    3,
    isBn ? DEFAULT_MARKETS_BN : DEFAULT_MARKETS_EN
  );
  const directSellCaption = normalizeString(
    data.directSellCaption,
    isBn
      ? `সরাসরি কৃষকের কাছ থেকে তাজা ${detectedCrop} কিনুন। ন্যায্য দামে পাইকারি ও খুচরা সরবরাহের জন্য যোগাযোগ করুন।`
      : `Fresh ${detectedCrop} available directly from the farm. Contact for fair wholesale or direct purchase.`
  );
  const voiceSummary = normalizeString(
    data.voiceSummary,
    isBn
      ? `আপনার ${detectedCrop}-এর প্রস্তাবিত দর বাজারের সাথে মিলিয়ে দেখা হয়েছে। বিক্রি চূড়ান্ত করার আগে আশেপাশের পাইকারি বাজারের দর যাচাই করুন।`
      : `Your offered price for ${detectedCrop} has been compared against current market benchmarks. Check nearby wholesale rates before finalizing the sale.`
  );

  return {
    detectedCrop,
    fairnessStatus,
    fairnessScore,
    offeredPricePerKg,
    estimatedRetailPrice,
    fairFarmerPriceMin,
    fairFarmerPriceMax,
    transportCostPerKg,
    middlemanProfitPerKg,
    totalPotentialLossBDT,
    verdictHeadline,
    negotiationTips,
    alternativeMarkets,
    directSellCaption,
    voiceSummary,
  };
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured." },
        { status: 500 }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    if (
      typeof rawBody !== "object" ||
      rawBody === null ||
      Array.isArray(rawBody)
    ) {
      return NextResponse.json(
        { error: "Request body must be a JSON object." },
        { status: 400 }
      );
    }

    const body = rawBody as Partial<AnalyzeRequestPayload>;
    const voiceTranscript =
      typeof body.voiceTranscript === "string"
        ? body.voiceTranscript.trim()
        : "";
    const crop = typeof body.crop === "string" ? body.crop.trim() : "";
    const district =
      typeof body.district === "string" ? body.district.trim() : "";
    const offeredPricePerKg =
      typeof body.offeredPricePerKg === "number" &&
      Number.isFinite(body.offeredPricePerKg)
        ? body.offeredPricePerKg
        : 0;
    const quantityMaund =
      typeof body.quantityMaund === "number" &&
      Number.isFinite(body.quantityMaund)
        ? body.quantityMaund
        : 0;
    const language: "bn" | "en" = body.language === "en" ? "en" : "bn";

    const hasVoiceTranscript = voiceTranscript.length > 0;
    const hasValidFormInput =
      crop.length > 0 && offeredPricePerKg > 0 && quantityMaund > 0;

    if (!hasVoiceTranscript && !hasValidFormInput) {
      return NextResponse.json(
        {
          error:
            "Provide either a non-empty voiceTranscript or valid crop, offeredPricePerKg (> 0), and quantityMaund (> 0).",
        },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });
    const prompt = buildAnalysisPrompt({
      voiceTranscript,
      crop,
      district,
      offeredPricePerKg,
      quantityMaund,
      language,
    });

    let responseText: string | undefined;
    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          temperature: 0.2,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedCrop: { type: Type.STRING },
              fairnessStatus: {
                type: Type.STRING,
                enum: ["EXPLOITED", "LOW", "FAIR"],
              },
              fairnessScore: { type: Type.NUMBER },
              offeredPricePerKg: { type: Type.NUMBER },
              estimatedRetailPrice: { type: Type.NUMBER },
              fairFarmerPriceMin: { type: Type.NUMBER },
              fairFarmerPriceMax: { type: Type.NUMBER },
              transportCostPerKg: { type: Type.NUMBER },
              middlemanProfitPerKg: { type: Type.NUMBER },
              totalPotentialLossBDT: { type: Type.NUMBER },
              verdictHeadline: { type: Type.STRING },
              negotiationTips: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              alternativeMarkets: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              directSellCaption: { type: Type.STRING },
              voiceSummary: { type: Type.STRING },
            },
            required: [
              "detectedCrop",
              "fairnessStatus",
              "fairnessScore",
              "offeredPricePerKg",
              "estimatedRetailPrice",
              "fairFarmerPriceMin",
              "fairFarmerPriceMax",
              "transportCostPerKg",
              "middlemanProfitPerKg",
              "totalPotentialLossBDT",
              "verdictHeadline",
              "negotiationTips",
              "alternativeMarkets",
              "directSellCaption",
              "voiceSummary",
            ],
          },
        },
      });
      responseText = response.text;
    } catch (aiError: unknown) {
      return NextResponse.json(
        {
          error: `AI analysis service failed: ${getErrorMessage(aiError)}`,
        },
        { status: 502 }
      );
    }

    if (!responseText || responseText.trim().length === 0) {
      return NextResponse.json(
        { error: "AI analysis service returned an empty response." },
        { status: 502 }
      );
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(stripMarkdownCodeFences(responseText));
    } catch {
      return NextResponse.json(
        { error: "AI analysis service returned malformed JSON." },
        { status: 502 }
      );
    }

    let result: MarketAnalysisResult;
    try {
      result = normalizeAnalysisResult(
        parsedJson,
        crop,
        offeredPricePerKg,
        quantityMaund,
        language
      );
    } catch (validationError: unknown) {
      return NextResponse.json(
        { error: getErrorMessage(validationError) },
        { status: 502 }
      );
    }

    return NextResponse.json(result, { status: 200 });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: getErrorMessage(error) },
      { status: 500 }
    );
  }
}
