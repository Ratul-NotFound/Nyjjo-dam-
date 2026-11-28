export type LanguageCode = "bn" | "en";
export type FairnessStatus = "EXPLOITED" | "LOW" | "FAIR";

export const KG_PER_MAUND = 40;

export interface CropData {
  id: string;
  nameBn: string;
  nameEn: string;
  dhakaRetailPrice: number; // BDT/kg (Dhaka Karwan Bazar retail)
  dhakaWholesalePrice: number; // BDT/kg (Dhaka Karwan Bazar wholesale)
  avgTransportCostPerKg: number; // BDT/kg average transport cost
  fairFarmerPriceMin: number; // BDT/kg recommended farmgate min
  fairFarmerPriceMax: number; // BDT/kg recommended farmgate max
}

export interface DistrictData {
  id: string;
  nameBn: string;
  nameEn: string;
}

export interface DemoPreset {
  id: string;
  labelBn: string;
  labelEn: string;
  cropId: string;
  districtId: string;
  offeredPricePerKg: number;
  quantityMaund: number;
}

export interface AnalyzeRequestPayload {
  crop: string;
  district: string;
  offeredPricePerKg: number;
  quantityMaund: number;
  voiceTranscript?: string;
  language: LanguageCode;
}

export interface MarketAnalysisResult {
  detectedCrop: string;
  fairnessStatus: FairnessStatus;
  fairnessScore: number; // 0 to 100
  offeredPricePerKg: number;
  estimatedRetailPrice: number;
  fairFarmerPriceMin: number;
  fairFarmerPriceMax: number;
  transportCostPerKg: number;
  middlemanProfitPerKg: number;
  totalPotentialLossBDT: number;
  verdictHeadline: string;
  negotiationTips: string[];
  alternativeMarkets: string[];
  directSellCaption: string;
  voiceSummary: string;
}

export const BD_CROPS: CropData[] = [
  {
    id: "tomato",
    nameBn: "টমেটো",
    nameEn: "Tomato",
    dhakaRetailPrice: 50,
    dhakaWholesalePrice: 38,
    avgTransportCostPerKg: 4.5,
    fairFarmerPriceMin: 26,
    fairFarmerPriceMax: 33,
  },
  {
    id: "potato",
    nameBn: "আলু",
    nameEn: "Potato",
    dhakaRetailPrice: 45,
    dhakaWholesalePrice: 36,
    avgTransportCostPerKg: 3.5,
    fairFarmerPriceMin: 25,
    fairFarmerPriceMax: 31,
  },
  {
    id: "onion",
    nameBn: "পেঁয়াজ",
    nameEn: "Onion",
    dhakaRetailPrice: 85,
    dhakaWholesalePrice: 72,
    avgTransportCostPerKg: 4.0,
    fairFarmerPriceMin: 54,
    fairFarmerPriceMax: 65,
  },
  {
    id: "brinjal",
    nameBn: "বেগুন",
    nameEn: "Brinjal",
    dhakaRetailPrice: 60,
    dhakaWholesalePrice: 46,
    avgTransportCostPerKg: 4.5,
    fairFarmerPriceMin: 32,
    fairFarmerPriceMax: 40,
  },
  {
    id: "green-chili",
    nameBn: "কাঁচামরিচ",
    nameEn: "Green Chili",
    dhakaRetailPrice: 160,
    dhakaWholesalePrice: 130,
    avgTransportCostPerKg: 6.0,
    fairFarmerPriceMin: 95,
    fairFarmerPriceMax: 118,
  },
  {
    id: "boro-rice",
    nameBn: "বোরো ধান",
    nameEn: "Boro Rice",
    dhakaRetailPrice: 65,
    dhakaWholesalePrice: 54,
    avgTransportCostPerKg: 3.0,
    fairFarmerPriceMin: 38,
    fairFarmerPriceMax: 46,
  },
  {
    id: "mango",
    nameBn: "আম",
    nameEn: "Mango",
    dhakaRetailPrice: 90,
    dhakaWholesalePrice: 70,
    avgTransportCostPerKg: 5.5,
    fairFarmerPriceMin: 48,
    fairFarmerPriceMax: 60,
  },
  {
    id: "cucumber",
    nameBn: "শসা",
    nameEn: "Cucumber",
    dhakaRetailPrice: 40,
    dhakaWholesalePrice: 30,
    avgTransportCostPerKg: 4.0,
    fairFarmerPriceMin: 20,
    fairFarmerPriceMax: 26,
  },
];

export const BD_DISTRICTS: DistrictData[] = [
  { id: "bogura", nameBn: "বগুড়া", nameEn: "Bogura" },
  { id: "rangpur", nameBn: "রংপুর", nameEn: "Rangpur" },
  { id: "rajshahi", nameBn: "রাজশাহী", nameEn: "Rajshahi" },
  { id: "tangail", nameBn: "টাঙ্গাইল", nameEn: "Tangail" },
  { id: "cumilla", nameBn: "কুমিল্লা", nameEn: "Cumilla" },
  { id: "jessore", nameBn: "যশোর", nameEn: "Jessore" },
  { id: "dinajpur", nameBn: "দিনাজপুর", nameEn: "Dinajpur" },
  { id: "sylhet", nameBn: "সিলেট", nameEn: "Sylhet" },
  { id: "dhaka", nameBn: "ঢাকা", nameEn: "Dhaka" },
];

export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: "bogura-tomato",
    labelBn: "বগুড়ার টমেটো • ১০৳ বনাম ৫০৳",
    labelEn: "Bogura Tomato • ৳10 vs ৳50",
    cropId: "tomato",
    districtId: "bogura",
    offeredPricePerKg: 10,
    quantityMaund: 30,
  },
  {
    id: "rangpur-potato",
    labelBn: "রংপুরের আলু • ১২৳ বনাম ৪৫৳",
    labelEn: "Rangpur Potato • ৳12 vs ৳45",
    cropId: "potato",
    districtId: "rangpur",
    offeredPricePerKg: 12,
    quantityMaund: 50,
  },
  {
    id: "rajshahi-mango",
    labelBn: "রাজশাহীর আম • ২৫৳ বনাম ৯০৳",
    labelEn: "Rajshahi Mango • ৳25 vs ৳90",
    cropId: "mango",
    districtId: "rajshahi",
    offeredPricePerKg: 25,
    quantityMaund: 20,
  },
];
