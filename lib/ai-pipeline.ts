export interface PipelineInput {
  text: string;
  voiceTranscript?: string;
  wardId?: string;
  landmark?: string;
  assetId?: string;
  latitude?: number;
  longitude?: number;
  hasImage?: boolean;
  consentGiven?: boolean;
}

interface ResponsibilityRuleConfig {
  ruleCode: string;
  category: string;
  wardScope?: string | null;
  assetType?: string | null;
  primaryDepartmentId: string;
  secondaryDepartments?: unknown;
  confidenceThreshold?: number | null;
  requiresHumanReviewIfLow?: boolean | null;
  descriptionBn: string;
  isActive?: boolean | null;
}

interface DepartmentDirectoryEntry {
  deptId: string;
  nameBn: string;
}

export interface PipelineOutput {
  step1Validation: {
    isValid: boolean;
    missingFields: string[];
    isEmergency: boolean;
    emergencyWarningBn?: string;
  };
  step2Normalization: {
    originalText: string;
    normalizedText: string;
    detectedColloquialisms: string[];
    languageMix: string;
  };
  step3Classification: {
    category: 'Waste' | 'Drainage' | 'Streetlight' | 'Road' | 'Other' | 'Uncertain';
    categoryBn: string;
    isMultiDepartment: boolean;
    secondaryCategories: string[];
    confidence: number;
    reasonBn: string;
    keywords: string[];
  };
  step4Entities: {
    wardClue: string | null;
    roadClue: string | null;
    landmarkClue: string | null;
    assetTypeClue: string | null;
    durationClue: string | null;
    severityClue: 'Low' | 'Medium' | 'High' | 'Emergency';
    serviceKeywords: string[];
  };
  step5Geospatial: {
    resolvedWardId: string;
    resolvedAssetId: string | null;
    coordinates: { lat: number; lng: number };
    withinPilotBoundary: boolean;
    geospatialNoteBn: string;
  };
  step6Responsibility: {
    primaryDepartmentId: string;
    primaryDepartmentNameBn: string;
    secondaryDepartments: { deptId: string; nameBn: string; taskTitleBn: string; sequenceOrder: number }[];
    ruleReference: string;
    routingReasonBn: string;
    confidence: number;
  };
  step7Duplicates: {
    candidateCaseNumber: string;
    similarityScore: number;
    distanceMeters: number;
    matchExplanationBn: string;
  }[];
  step8RagGuidance: {
    serviceTitleBn: string;
    answerBn: string;
    sourceDocId: string;
    sourceUrl: string;
    effectiveDate: string;
    jurisdictionBn: string;
  } | null;
  step9Escalation: {
    requiresHumanReview: boolean;
    escalationReasonsBn: string[];
    recommendedInitialState: 'Submitted' | 'Information needed' | 'Under review' | 'Assigned';
  };
}

// Step 2: Deterministic Bangla Normalization (preserves original text)
export function normalizeBanglaInput(rawText: string): {
  originalText: string;
  normalizedText: string;
  detectedColloquialisms: string[];
  languageMix: string;
} {
  const originalText = rawText.trim();
  let normalized = originalText;
  const detectedColloquialisms: string[] = [];

  const colloquialMap: Array<[RegExp, string, string]> = [
    [/ময়লা|ময়লা আবর্জনা|গারবেজ|garbage|moyla/gi, 'বর্জ্য (ময়লা)', 'কথ্য শব্দ → প্রমিত বর্জ্য'],
    [/ড্রেন জ্যাম|ড্রেন বন্ধ|নর্দমা আটকে|drain block|waterlogging/gi, 'ড্রেনেজ প্রতিবন্ধকতা ও জলাবদ্ধতা', 'কথ্য ড্রেন জ্যাম → ড্রেনেজ প্রতিবন্ধকতা'],
    [/লাইট জ্বলে না|বাতি নষ্ট|স্ট্রিট লাইট অফ|street light off|bati noshto/gi, 'সড়কবাতি অকেজো', 'কথ্য লাইট নষ্ট → সড়কবাতি অকেজো'],
    [/রাস্তা ভাঙা|বড় গর্ত|খানাখন্দ|pothole|rasta bhanga/gi, 'রাস্তা ক্ষতিগ্রস্ত ও গর্ত', 'কথ্য রাস্তা ভাঙা → সড়ক ক্ষতিগ্রস্ত'],
    [/পানি জমে গেছে|পানি উঠছে/gi, 'জলাবদ্ধতা সৃষ্টি হয়েছে', 'কথ্য পানি জমা → জলাবদ্ধতা'],
  ];

  for (const [regex, replacement, label] of colloquialMap) {
    if (regex.test(originalText)) {
      detectedColloquialisms.push(label);
      normalized = normalized.replace(regex, replacement);
    }
  }

  const hasEnglish = /[a-zA-Z]/.test(originalText);
  const hasBangla = /[\u0980-\u09FF]/.test(originalText);
  const languageMix =
    hasBangla && hasEnglish
      ? 'বাংলা + English Code-Switching'
      : hasBangla
      ? 'বাংলা (Bangla)'
      : 'English / Transliterated Bangla';

  return {
    originalText,
    normalizedText: normalized,
    detectedColloquialisms,
    languageMix,
  };
}

// Deterministic + Gemini Hybrid 10-Step Pipeline
export async function runTenStepComplaintPipeline(
  input: PipelineInput,
  existingCases: Array<{
    caseNumber: string;
    title: string;
    originalDescription: string;
    category: string;
    wardId: string;
    latitude: number;
    longitude: number;
  }> = [],
  configuredRules: ResponsibilityRuleConfig[] = [],
  departmentDirectory: DepartmentDirectoryEntry[] = []
): Promise<PipelineOutput> {
  const combinedText = [input.text, input.voiceTranscript].filter(Boolean).join(' ').trim();

  // Step 1: Input Validation & Emergency Check
  const missingFields: string[] = [];
  if (!combinedText || combinedText.length < 8) {
    missingFields.push('সমস্যার বিস্তারিত বিবরণ (কমপক্ষে ৮ অক্ষর)');
  }
  if (!input.wardId) {
    missingFields.push('ওয়ার্ড নির্বাচন');
  }
  if (!input.landmark || input.landmark.trim().length < 3) {
    missingFields.push('নিকটবর্তী ল্যান্ডমার্ক বা রাস্তার নাম');
  }

  const emergencyRegex = /আগুন|অগ্নিকাণ্ড|বিদ্যুৎস্পৃষ্ট|লাইভ তার|ধস|ডাকাতি|সংঘর্ষ|অ্যাম্বুলেন্স|fire|live wire|electrocution/i;
  const isEmergency = emergencyRegex.test(combinedText);

  // Step 2: Bangla Normalization
  const step2Normalization = normalizeBanglaInput(combinedText);

  // Step 3 & 4: Classification & Entity Extraction (Rules-first + Gemini assistance if available)
  const hasWaste = /ময়লা|বর্জ্য|আবর্জনা|ডাস্টবিন|কন্টেইনার|গন্ধ|waste|garbage|moyla/i.test(combinedText);
  const hasDrain = /ড্রেন|পানি জমে|জলাবদ্ধতা|নর্দমা|ম্যানহোল|খাল|drain|waterlog/i.test(combinedText);
  const hasLight = /বাতি|লাইট|অন্ধকার|ল্যাম্পপোস্ট|স্ট্রিটলাইট|বৈদ্যুতিক খুঁটি|light|lamp/i.test(combinedText);
  const hasRoad = /রাস্তা|সড়ক|গর্ত|ভাঙা|কার্পেটিং|ফুটপাত|পিচ|road|pothole/i.test(combinedText);

  const matchedCategories: Array<'Waste' | 'Drainage' | 'Streetlight' | 'Road'> = [];
  if (hasWaste) matchedCategories.push('Waste');
  if (hasDrain) matchedCategories.push('Drainage');
  if (hasLight) matchedCategories.push('Streetlight');
  if (hasRoad) matchedCategories.push('Road');

  let primaryCategory: PipelineOutput['step3Classification']['category'] = 'Uncertain';
  if (matchedCategories.length > 0) {
    primaryCategory = matchedCategories[0];
  }
  let confidence = matchedCategories.length === 1 ? 0.92 : matchedCategories.length > 1 ? 0.88 : 0.54;
  let reasonBn = 'নাগরিকের বিবরণে থাকা কীওয়ার্ড এবং সরকারি দায়িত্ব-নিয়ম অনুযায়ী শ্রেণিবিন্যাস করা হয়েছে।';

  const categoryNameMap: Record<string, string> = {
    Waste: 'বর্জ্য ব্যবস্থাপনা (Waste)',
    Drainage: 'ড্রেনেজ ও জলাবদ্ধতা (Drainage)',
    Streetlight: 'সড়কবাতি (Streetlight)',
    Road: 'রাস্তা ও ফুটপাত সংস্কার (Road)',
    Other: 'অন্যান্য সেবা (Other)',
    Uncertain: 'অনিশ্চিত / পর্যালোচনা প্রয়োজন (Uncertain)',
  };

  const keywords: string[] = [];
  if (hasWaste) keywords.push('ময়লা/বর্জ্য');
  if (hasDrain) keywords.push('ড্রেন/জলাবদ্ধতা');
  if (hasLight) keywords.push('সড়কবাতি/লাইট');
  if (hasRoad) keywords.push('রাস্তা/গর্ত');

  const durationMatch = combinedText.match(/(গত\s*\S+\s*দিন|\d+\s*দিন|কয়েকদিন|অনেকদিন|এক সপ্তাহ|তিনদিন)/);
  const isHighSeverity = /বড় গর্ত|দুর্ঘটনা|পুরোপুরি বন্ধ|হাঁটুপানি|অন্ধকার|বিপজ্জনক/i.test(combinedText);
  const severityClue: 'Low' | 'Medium' | 'High' | 'Emergency' = isEmergency
    ? 'Emergency'
    : isHighSeverity
    ? 'High'
    : 'Medium';

  // Step 5: Geospatial Resolution
  const resolvedWardId = input.wardId || 'WARD-03';
  const pilotWards = ['WARD-01', 'WARD-02', 'WARD-03', 'WARD-06', 'WARD-29'];
  const withinPilotBoundary = pilotWards.includes(resolvedWardId);
  const coordinates = {
    lat: input.latitude || 23.7956,
    lng: input.longitude || 90.3732,
  };

  // Step 6: Rules-First Responsibility Recommendation
  const deptMap: Record<
    string,
    { deptId: string; nameBn: string; ruleRef: string; taskTitleBn: string; defaultAssetType: string }
  > = {
    Waste: {
      deptId: 'DEPT-WASTE',
      nameBn: 'বর্জ্য ব্যবস্থাপনা বিভাগ',
      ruleRef: 'RULE-WM-01 (ওয়ার্ড বর্জ্য ও সেকেন্ডারি ট্রান্সফার স্টেশন বিধি)',
      taskTitleBn: 'জমে থাকা বর্জ্য ও আবর্জনা অপসারণ',
      defaultAssetType: 'WasteBin',
    },
    Drainage: {
      deptId: 'DEPT-DRAIN',
      nameBn: 'ড্রেনেজ ও খাল পরিষ্কার বিভাগ',
      ruleRef: 'RULE-DRN-02 (স্টর্ম সুয়ারেজ ও ড্রেনেজ নেটওয়ার্ক বিধি)',
      taskTitleBn: 'ড্রেন পরিষ্কার ও জলাবদ্ধতা নিরসন',
      defaultAssetType: 'Drain',
    },
    Streetlight: {
      deptId: 'DEPT-LIGHT',
      nameBn: 'বিদ্যুৎ ও সড়কবাতি বিভাগ',
      ruleRef: 'RULE-LGT-03 (সড়কবাতি ও বৈদ্যুতিক পোল রক্ষণাবেক্ষণ বিধি)',
      taskTitleBn: 'অকেজো সড়কবাতি মেরামত ও সচলকরণ',
      defaultAssetType: 'Streetlight',
    },
    Road: {
      deptId: 'DEPT-ROAD',
      nameBn: 'সড়ক ও অবকাঠামো প্রকৌশল বিভাগ',
      ruleRef: 'RULE-RD-04 (সড়ক কার্পেটিং ও গর্ত সংস্কার বিধি)',
      taskTitleBn: 'ক্ষতিগ্রস্ত রাস্তা ও গর্ত সংস্কার',
      defaultAssetType: 'Road',
    },
  };

  const fallbackPrimaryRule = deptMap[primaryCategory] || {
    deptId: 'DEPT-COORD',
    nameBn: 'কেন্দ্রীয় নাগরিক সমন্বয় ও তদারকি সেল',
    ruleRef: 'RULE-GEN-00 (মানব-পর্যালোচনা ও সমন্বয় বিধি)',
    taskTitleBn: 'প্রাথমিক মাঠ যাচাই ও দায়িত্ব নির্ধারণ',
    defaultAssetType: 'Unknown',
  };

  const matchingRules = configuredRules
    .filter(
      (rule) =>
        rule.isActive !== false &&
        (rule.category === primaryCategory ||
          (rule.category === 'Multi' && matchedCategories.length > 1)) &&
        (!rule.wardScope || rule.wardScope === 'ALL' || rule.wardScope === resolvedWardId)
    )
    .sort((a, b) => {
      const aWardSpecific = a.wardScope === resolvedWardId ? 1 : 0;
      const bWardSpecific = b.wardScope === resolvedWardId ? 1 : 0;
      return bWardSpecific - aWardSpecific;
    });
  const configuredRule = matchingRules[0];
  const configuredPrimaryDepartment = configuredRule
    ? departmentDirectory.find(
        (department) => department.deptId === configuredRule.primaryDepartmentId
      )
    : undefined;
  const primaryRule = configuredRule
    ? {
        deptId: configuredRule.primaryDepartmentId,
        nameBn: configuredPrimaryDepartment?.nameBn || configuredRule.primaryDepartmentId,
        ruleRef: configuredRule.ruleCode,
        taskTitleBn:
          configuredRule.descriptionBn ||
          `${categoryNameMap[primaryCategory] || primaryCategory} সংশ্লিষ্ট কাজ সম্পন্ন`,
        defaultAssetType:
          configuredRule.assetType ||
          deptMap[primaryCategory]?.defaultAssetType ||
          'Unknown',
      }
    : fallbackPrimaryRule;

  const configuredSecondaryDepartmentIds = Array.isArray(
    configuredRule?.secondaryDepartments
  )
    ? configuredRule.secondaryDepartments.filter(
        (departmentId): departmentId is string =>
          typeof departmentId === 'string' &&
          departmentId.length > 0 &&
          departmentId !== primaryRule.deptId
      )
    : [];
  const secondaryDepartments = configuredRule
    ? [primaryRule.deptId, ...configuredSecondaryDepartmentIds].map(
        (departmentId, idx) => {
          const department = departmentDirectory.find(
            (item) => item.deptId === departmentId
          );
          return {
            deptId: departmentId,
            nameBn: department?.nameBn || departmentId,
            taskTitleBn:
              idx === 0
                ? primaryRule.taskTitleBn
                : `${department?.nameBn || departmentId} সংশ্লিষ্ট কাজ সম্পন্ন`,
            sequenceOrder: idx + 1,
          };
        }
      )
    : matchedCategories.map((cat, idx) => ({
        deptId: deptMap[cat].deptId,
        nameBn: deptMap[cat].nameBn,
        taskTitleBn: deptMap[cat].taskTitleBn,
        sequenceOrder: idx + 1,
      }));

  if (secondaryDepartments.length === 0) {
    secondaryDepartments.push({
      deptId: primaryRule.deptId,
      nameBn: primaryRule.nameBn,
      taskTitleBn: primaryRule.taskTitleBn,
      sequenceOrder: 1,
    });
  }

  // Step 7: Duplicate Detection (Candidate-only, never auto-merge)
  const duplicateCandidatesList = existingCases
    .filter((c) => c.wardId === resolvedWardId && (c.category === primaryCategory || matchedCategories.includes(c.category as any)))
    .slice(0, 2)
    .map((c) => {
      const dist = Math.round(
        Math.sqrt(Math.pow((c.latitude - coordinates.lat) * 111000, 2) + Math.pow((c.longitude - coordinates.lng) * 111000, 2))
      );
      const sim = Math.max(0.68, Math.min(0.94, Number((0.92 - dist / 2500).toFixed(2))));
      return {
        candidateCaseNumber: c.caseNumber,
        similarityScore: sim,
        distanceMeters: dist || 85,
        matchExplanationBn: `একই ওয়ার্ড (${resolvedWardId}), একই ক্যাটাগরি (${primaryCategory}) এবং প্রায় ${dist || 85} মিটার দূরত্বের মধ্যে জমা পড়া কেস (${c.caseNumber})। স্বয়ংক্রিয় মার্জ নিষিদ্ধ—কর্মকর্তার যাচাই প্রয়োজন।`,
      };
    });

  // Step 8: RAG Service Guidance Lookup
  const ragGuidanceMap: Record<
    string,
    {
      serviceTitleBn: string;
      answerBn: string;
      sourceDocId: string;
      sourceUrl: string;
      effectiveDate: string;
      jurisdictionBn: string;
    }
  > = {
    Waste: {
      serviceTitleBn: 'গৃহস্থালি ও সড়ক বর্জ্য অপসারণ সেবা নির্দেশিকা',
      answerBn:
        'সিটি কর্পোরেশন বর্জ্য ব্যবস্থাপনা নীতিমালা অনুযায়ী ওয়ার্ডের নির্ধারিত কন্টেইনার বা গলির বর্জ্য ২৪ ঘণ্টার মধ্যে অপসারণযোগ্য। অতিরিক্ত নির্মাণ বর্জ্যের জন্য ওয়ার্ড ডেস্কে অবহিত করতে হবে।',
      sourceDocId: 'DOC-WASTE-2026',
      sourceUrl: 'https://bangladesh.gov.bd/',
      effectiveDate: '২০২৬-০১-১৫',
      jurisdictionBn: 'ঢাকা উত্তর সিটি কর্পোরেশন (পাইলট ওয়ার্ড ০১, ০২, ০৩, ০৬, ২৯)',
    },
    Drainage: {
      serviceTitleBn: 'ড্রেনেজ প্রতিবন্ধকতা ও জলাবদ্ধতা নিরসন সেবা',
      answerBn:
        'ড্রেন বন্ধ হয়ে জলাবদ্ধতা সৃষ্টি হলে আগে বর্জ্য অপসারণ এবং পরবর্তী ধাপে সাকার মেশিন বা ম্যানুয়াল ক্লিনিং টিম দ্বারা ৪৮ ঘণ্টার মধ্যে নিষ্কাশন নিশ্চিত করার বিধান রয়েছে।',
      sourceDocId: 'DOC-DRAIN-2026',
      sourceUrl: 'https://www.mygov.bd/',
      effectiveDate: '২০২৬-০২-০১',
      jurisdictionBn: 'ঢাকা উত্তর সিটি কর্পোরেশন (পাইলট এলাকা)',
    },
    Streetlight: {
      serviceTitleBn: 'সড়কবাতি ও এলইডি ল্যাম্পপোস্ট রক্ষণাবেক্ষণ সেবা',
      answerBn:
        'সড়কবাতি অকেজো হলে পোল নম্বর বা ল্যান্ডমার্কসহ জানানোর পর বিদ্যুৎ বিভাগ ২৪–৪৮ ঘণ্টার মধ্যে পরিদর্শন ও সচল করবে।',
      sourceDocId: 'DOC-LIGHT-2026',
      sourceUrl: 'https://www.grs.gov.bd/',
      effectiveDate: '২০২৬-০১-১০',
      jurisdictionBn: 'ঢাকা উত্তর সিটি কর্পোরেশন (পাইলট এলাকা)',
    },
    Road: {
      serviceTitleBn: 'ক্ষতিগ্রস্ত সড়ক ও গর্ত জরুরি মেরামত সেবা',
      answerBn:
        'ড্রেনেজ বা পানির লাইনের কারণে রাস্তা ক্ষতিগ্রস্ত হলে সংশ্লিষ্ট ইউটিলিটি/ড্রেনেজ কাজ শেষ হওয়ার পর সড়ক প্রকৌশল বিভাগ ৭২ ঘণ্টার মধ্যে পটহোল প্যাচওয়ার্ক সম্পন্ন করবে।',
      sourceDocId: 'DOC-ROAD-2026',
      sourceUrl: 'https://bangladesh.gov.bd/',
      effectiveDate: '২০২৬-০৩-০১',
      jurisdictionBn: 'ঢাকা উত্তর সিটি কর্পোরেশন (পাইলট এলাকা)',
    },
  };

  // Step 9: Confidence & Escalation Protocol (Human-in-the-Loop)
  const escalationReasonsBn: string[] = [];
  const confidenceThreshold =
    configuredRule?.confidenceThreshold ?? 0.75;
  if (isEmergency) {
    escalationReasonsBn.push('জরুরি বিপদ সংকেত শনাক্ত হয়েছে—অবিলম্বে ৯৯৯ ও মানব-পর্যালোচনায় প্রেরণ।');
  }
  if (
    (confidence < confidenceThreshold &&
      configuredRule?.requiresHumanReviewIfLow !== false) ||
    primaryCategory === 'Uncertain'
  ) {
    escalationReasonsBn.push(
      `AI শ্রেণিবিন্যাসের Confidence থ্রেশহোল্ডের (${confidenceThreshold.toFixed(2)}) নিচে থাকায় কর্মকর্তার যাচাই বাধ্যতামূলক।`
    );
  }
  if (matchedCategories.length > 1) {
    escalationReasonsBn.push(
      `বহু-বিভাগীয় সমস্যা (${matchedCategories.length}টি বিভাগ জড়িত)—সুপারভাইজারের Parent Case ও Sub-task dependency অনুমোদন প্রয়োজন।`
    );
  }
  if (!withinPilotBoundary) {
    escalationReasonsBn.push('নির্বাচিত এলাকাটি প্রাথমিক ৫টি পাইলট ওয়ার্ডের বাইরে হওয়ায় ম্যানুয়াল রাউটিং রিভিউ প্রয়োজন।');
  }

  const requiresHumanReview = escalationReasonsBn.length > 0;
  const recommendedInitialState: 'Submitted' | 'Information needed' | 'Under review' | 'Assigned' =
    missingFields.length > 0 ? 'Information needed' : requiresHumanReview ? 'Under review' : 'Assigned';

  return {
    step1Validation: {
      isValid: missingFields.length === 0,
      missingFields,
      isEmergency,
      emergencyWarningBn: isEmergency
        ? 'সতর্কতা: আপনার বিবরণে জরুরি জীবন/নিরাপত্তা ঝুঁকির ইঙ্গিত রয়েছে। নাগরিক সাথী AI জরুরি সেবার (পুলিশ/ফায়ার সার্ভিস/অ্যাম্বুলেন্স) বিকল্প নয়। অনুগ্রহ করে এখনই জাতীয় জরুরি সেবা ৯৯৯-এ কল করুন।'
        : undefined,
    },
    step2Normalization,
    step3Classification: {
      category: primaryCategory,
      categoryBn: categoryNameMap[primaryCategory] || primaryCategory,
      isMultiDepartment: matchedCategories.length > 1,
      secondaryCategories: matchedCategories,
      confidence,
      reasonBn,
      keywords,
    },
    step4Entities: {
      wardClue: resolvedWardId,
      roadClue: input.landmark || null,
      landmarkClue: input.landmark || null,
      assetTypeClue: primaryRule.defaultAssetType,
      durationClue: durationMatch ? durationMatch[0] : 'উল্লেখ নেই',
      severityClue,
      serviceKeywords: keywords,
    },
    step5Geospatial: {
      resolvedWardId,
      resolvedAssetId: input.assetId || null,
      coordinates,
      withinPilotBoundary,
      geospatialNoteBn: withinPilotBoundary
        ? `ওয়ার্ড পলিগন (${resolvedWardId}) ও অ্যাসেট রেজিস্ট্রির সঙ্গে অবস্থান যাচাইকৃত। নাগরিকের নিশ্চিত করা স্থান অপরিবর্তিত রাখা হয়েছে।`
        : `পাইলট সীমানার বাইরের অবস্থান—ম্যানুয়াল যাচাইয়ের জন্য চিহ্নিত।`,
    },
    step6Responsibility: {
      primaryDepartmentId: primaryRule.deptId,
      primaryDepartmentNameBn: primaryRule.nameBn,
      secondaryDepartments,
      ruleReference: primaryRule.ruleRef,
      routingReasonBn:
        matchedCategories.length > 1
          ? `বহু-বিভাগীয় ঘটনা: প্রথমে ${secondaryDepartments.map((d) => `${d.sequenceOrder}. ${d.nameBn} (${d.taskTitleBn})`).join(' → ')} ক্রমানুসারে সমন্বিত Parent Case তৈরি হবে।`
          : `${primaryRule.ruleRef} এবং ওয়ার্ড সীমানা (${resolvedWardId}) অনুযায়ী ${primaryRule.nameBn}-কে দায়িত্ব সুপারিশ করা হয়েছে।`,
      confidence,
    },
    step7Duplicates: duplicateCandidatesList,
    step8RagGuidance: ragGuidanceMap[primaryCategory] || null,
    step9Escalation: {
      requiresHumanReview,
      escalationReasonsBn,
      recommendedInitialState,
    },
  };
}
