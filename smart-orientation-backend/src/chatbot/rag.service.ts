import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { IntentDetectorService } from './intent-detector.service';
import {
  ProfileFilterService,
  StudentProfile,
} from './services/profile-filter.service';
import { VectorStoreService } from '../ai/vector-store/vector-store.service';

export type AdmissionLevel = 'safe' | 'possible' | 'hard' | 'impossible';
export type ProgramDomain =
  | 'tech'
  | 'health'
  | 'business'
  | 'sport'
  | 'art'
  | 'engineering'
  | 'letters'
  | 'other';

export type RagQuery = {
  message?: string;
  bacType?: string;
  score?: number;
  limit?: number;
  interest?: string;
};

export type GuideBacType = {
  type: string;
  capacity?: number;
  lastScore?: number | null;
};

export type GuideProgram = {
  code: string;
  name?: string;
  program: string;
  institution: string;
  specialization?: string;
  description?: string;
  domain?: ProgramDomain;
  formula?: string;
  bacTypes?: GuideBacType[];
};

export type FieldData = {
  field: string;
  keywords: string[];
  demand_in_tunisia?: string;
  future_outlook?: string;
  unemployment_risk?: string;
};

export type JobData = {
  title: string;
  description: string;
  skills: string[];
  demand: string;
  unemployment_rate: number;
  salary_level?: string;
  senior_salary?: string;
};

export type JobDomainData = {
  field: string;
  keywords: string[];
  jobs: JobData[];
};

export type RankedProgram = GuideProgram & {
  matchingBac?: GuideBacType;
  admissionLevel: AdmissionLevel;
  admissionGap?: number;
  rankScore: number;
  matchedKeywords: string[];
};

export type RagResult = {
  bacType?: string;
  score?: number;
  field?: FieldData;
  jobs: JobData[];
  programs: RankedProgram[];
};

// ============================================
// 🧠 DECISION ENGINE TYPES
// ============================================

export type DifficultyLevel = 'Safe' | 'Medium' | 'Difficult';

export type ClassifiedProgram = RankedProgram & {
  difficulty: DifficultyLevel;
  gap: number;
};

export type DecisionOptions = {
  best: ClassifiedProgram;
  backup?: ClassifiedProgram;
  risky?: ClassifiedProgram;
};

export type MemoryData = {
  interest?: string;
  difficulty?: 'easy' | 'challenge';
  preferredTrack?: string;
  askedQuestions: string[];
  rejectedDomains: string[];
};

export type FollowUpQuestion = {
  text: string;
  category: 'refinement' | 'confirmation' | 'comparison';
};

export type DecisionContext = {
  field: FieldData | null;
  programs: ClassifiedProgram[];
  jobs: JobData[];
  options: DecisionOptions | null;
  memory: MemoryData;
  followUp: FollowUpQuestion;
};

export type RagMergedResult = RagResult & {
  demand?: string;
  unemployment?: string;
  outlook?: string;
  unemploymentRate?: number | null;
  decisionOptions?: DecisionOptions;
  followUpQuestion?: string;
};

export type EmploymentInsights = {
  demand: string;
  demandLevel: 'high' | 'medium' | 'low' | 'unknown';
  unemploymentRisk: string;
  unemploymentRiskLevel: 'low' | 'moderate' | 'high' | 'unknown';
  unemploymentRate: number | null;
  outlook: string;
  jobs: JobData[];
};

type FieldsJsonData = {
  fields?: FieldData[];
};

/**
 * Normalize Arabic text: removes combining marks, normalizes alef/hamza variants.
 *
 * CRITICAL ORDER:
 * 1. Normalize Arabic consonants FIRST (while characters are still pre-composed)
 * 2. Then NFKD decompose to separate combining marks
 * 3. Then remove all combining marks (both Latin [\u0300-\u036f] and Arabic [\u064B-\u065F...])
 * 4. Then clean up punctuation and whitespace
 */
export function normalizeText(text: string) {
  if (!text) return '';
  let s = text
    .normalize('NFKC')
    .toLowerCase();

  // ---------------------------------------------------
  // Arabic consonant normalization (BEFORE NFKD)
  // These run on pre-composed characters so we can catch
  // "إ" (U+0625), "أ" (U+0623), "آ" (U+0622), etc.
  // BEFORE they get decomposed by NFKD.
  // ---------------------------------------------------
  s = s
    // Normalize all alef-with-hamza variants to plain alef
    .replace(/[أإآٲٳٱ]/g, 'ا')
    // Teh marbuta → heh
    .replace(/ة/g, 'ه')
    // Alif maksura → yeh
    .replace(/[ىٙ]/g, 'ي')
    // Waw-with-hamza → waw
    .replace(/ؤ/g, 'و')
    // Yeh-with-hamza → yeh
    .replace(/ئ/g, 'ي')
    // Remove tatweel/kashida
    .replace(/[ـ]/g, '')
    // Other common Arabic letter normalizations
    .replace(/[ٱ]/g, 'ا');

  // ---------------------------------------------------
  // Now decompose and strip combining marks
  // ---------------------------------------------------
  s = s
    .normalize('NFKD')
    // Latin combining marks (accents on Latin letters)
    .replace(/[\u0300-\u036f]/g, '')
    // Arabic combining marks & diacritics
    // U+064B–U+065F: Arabic diacritical marks (fatha, damma, kasra, shadda, sukun, etc.)
    // U+0670: Arabic letter superscript alef
    // U+0610–U+061A: Arabic sign-based marks
    // U+06D6–U+06ED: Arabic small high/medium marks
    .replace(/[\u064B-\u065F\u0670\u0610-\u061A\u06D6-\u06ED]/g, '')
    // Additional catch: anything in the "Combining Diacritical Marks Supplement" block
    .replace(/[\u1DC0-\u1DFF]/g, '')
    // Additional catch: any general combining marks
    .replace(/[\uFE20-\uFE2F]/g, '');

  // ---------------------------------------------------
  // Latin ligature replacements
  // ---------------------------------------------------
  s = s
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/[’'`´]/g, ' ');

  // ---------------------------------------------------
  // Remove non-alphanumeric, non-Arabic, non-space chars
  // ---------------------------------------------------
  s = s
    .replace(/[؟?.,:;!]/g, ' ')
    .replace(/[^a-zA-Z0-9\u0600-\u06FF\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return s;
}


/**
 * Enhanced Arabic normalization: handles hamza variants, teh marbuta, alif maksura.
 */
export function normalizeArabic(text: string): string {
  return (text || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[أإآءئٕ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/[ًٌٍَُِّْٰٖٓٔ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Fuzzy match score between two strings using character overlap.
 * Used for typo-tolerant matching in short queries.
 */
export function fuzzyMatch(a: string, b: string): number {
  const na = normalizeText(a);
  const nb = normalizeText(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  if (na.includes(nb) || nb.includes(na)) return 0.9;

  const short = na.length <= nb.length ? na : nb;
  const long = na.length <= nb.length ? nb : na;
  const threshold = Math.ceil(short.length * 0.7);

  let matches = 0;
  for (let i = 0; i < short.length; i++) {
    if (long.includes(short[i])) matches++;
  }

  return matches >= threshold ? matches / short.length : 0;
}

/**
 * Tunisian dialect and common misspelling replacements for robust matching.
 */
export function getTunisianVariants(word: string): string[] {
  const variants: string[] = [word];
  const map: Record<string, string[]> = {
    chnowa: ['شنو', 'شنوا', 'اشنو', 'شنوة', 'chnowa', 'chnoua'],
    kifech: ['كيفاش', 'kifech', 'kifach', 'كيفاه'],
    nheb: ['نحب', 'n7eb', 'na7eb', 'nhebou'],
    khedma: ['خدمة', 'khedma', '5edma', 'khdma'],
    trabzi: ['ترابزي', 'trabzi', 'trabassi'],
    madame: ['مدام', 'madame', 'madam'],
  };
  const lowered = word.toLowerCase();
  for (const [, vals] of Object.entries(map)) {
    if (vals.includes(lowered)) {
      variants.push(...vals.filter((v) => v !== lowered));
    }
  }
  return [...new Set(variants)];
}

export function getFormulaSearchTerms(formula?: string): string {
  if (!formula) return '';

  const normalizedFormula = formula.toUpperCase();
  const terms: string[] = [];

  const formulaAliases: [RegExp, string][] = [
    [/\bANG\b/, 'anglais langues'],
    [/\bAR\b/, 'arabe lettres'],
    [/\bF\b|\bFR\b/, 'francais français langues'],
    [/\bESP\b/, 'espagnol langues'],
    [/\bIT\b/, 'italien langues'],
    [/\bALL\b/, 'allemand langues'],
    [
      /\bHG\b/,
      'histoire geographie géographie sciences humaines humanites humanités',
    ],
    [/\bPH\b/, 'philosophie psychologie sciences humaines humanites humanités'],
  ];

  for (const [pattern, words] of formulaAliases) {
    if (pattern.test(normalizedFormula)) terms.push(words);
  }

  return terms.join(' ');
}

export /**
 * Tunisian dialect terms mapped to field aliases for better multilingual matching.
 */
const TUNISIAN_TERMS: Record<string, string[]> = {
  it: [
    'انفورماتيك',
    'اعلامية',
    'إعلامية',
    'معلوماتية',
    'تقنية',
    'التقنية',
    'it',
    'info',
    'ordi',
    'pc',
    'ordinateur',
  ],
  health: ['صحة', 'طب', 'سبيطار', 'مستشفى', 'حكيم', 'دكتور'],
  engineering: ['هندسة', 'مهندس', 'ميكانيك', 'ميكانيكي', 'كهرباء', 'كهربايي'],
  business: ['تجارة', 'بيزنيس', 'ماجر', 'kholding', 'kharid', 'شركة'],
  sport: ['رياضة', 'سبور', 'تمارين', 'جيم', 'gym', 'كمال أجسام'],
  art: ['فن', 'تصميم', 'ديزاين', 'صورة', 'تصوير', 'غرافيزم'],
    letters: ['آداب', 'أدب', 'أدبية', 'لغات', 'ترجمة', 'صحافة', 'كتابة', 'langue'],
};

export const FIELD_ALIASES = {
  engineering: [
    'génie',
    'engineering',
    'ingenierie',
    'civil',
    'mécanique',
    'mecanique',
    'electrique',
    'électrique',
    'industrie',
    'industriel',
    'الهندسة',
    'مدنية',
    'ميكانيك',
    'كهرباء',
    'صناعة',
  ],

  it: [
    'informatique',
    'dev',
    'web',
    'data',
    'cyber',
    'programmation',
    'اعلامية',
    'إعلامية',
    'معلوماتية',
    'برمجة',
    'العلوم المعلوماتية',
    'هندسة نظم المعلومات',
    'الإعلامية',
    'تقنيات الإعلامية',
    'تكنولوجيا المعلومات',
    'علوم وتقنيات المعلومات',
    'المعلومات والاتصالات',
    'تكنولوجيا المعلومات والاتصالات',
    'informatia',
    'informatique de gestion',
    'tic',
    'réseaux',
    'développement',
    'systèmes informatiques',
    'logiciel',
    'software',
    'it',
    'multimédia',
    'data',
    'cybersécurité',
    'شبكات',
    'تطوير',
    'حاسوب',
    'تكنولوجيا',
    'تقنية',
  ],

  health: ['santé', 'medical', 'médecine', 'pharmacie', 'طب', 'صيدلة', 'صحة'],

  sport: ['sport', 'coach', 'kiné', 'رياضة', 'تربية بدنية'],

  art: ['art', 'design', 'cinema', 'musique', 'فن', 'تصميم'],

  business: [
    'business',
    'finance',
    'management',
    'gestion',
    'commerce',
    'تصرف',
    'اقتصاد',
  ],

  letters: [
    'lettres',
    'lettre',
    'langues',
    'langue',
    'linguistique',
    'litterature',
    'littérature',
    'francais',
    'français',
    'anglais',
    'arabe',
    'traduction',
    'traducteur',
    'journalisme',
    'journaliste',
    'redaction',
    'redacteur',
    'presse',
    'media',
    'droit',
    'civilisation',
    'sciences humaines',
    'humanites',
    'humanités',
    'philosophie',
    'histoire',
    'géographie',
    'geographie',
    'sociologie',
    'psychologie',
    'education',
    'éducation',
    'law',
    'حقوق',
    'آداب',
    'لغات',
    'ترجمة',
    'صحافة',
    'تواصل',
    // Guide titles are mostly Arabic — Latin-only filters excluded almost all rows
    'العربية',
    'الفرنسية',
    'الانجليزية',
    'الإنجليزية',
    'الاسبانية',
    'الايطالية',
    'الالمانية',
    'اللغات',
    'اللغة',
    'القانون',
    'الانسانية',
    'الإنسانية',
    'الاداب',
    'الآداب',
    'الشريعة',
    'علوم انسانية',
    'علوم الانسانية',
    'العلوم الانسانية',
    'العلوم الإنسانية',
    'فلسفة',
    'جغرافيا',
    'جغرافية',
    'الانسانية',
    'والاداب',
    'الادب',
    'الأدب',
    'أدب',
    'أدبية',
  ],
} as const;

type FieldAliasKey = keyof typeof FIELD_ALIASES;

export function detectField(message: string): FieldAliasKey | null {
  const normalized = normalizeText(message);
  if (!normalized) return null;

  // Letters/Languages high-priority regex (covers most language/humanities/law cases)
  if (
    /\b(litterair\w*|litterature|lettres?|langues?|linguistique|droit|humanites?|humaines?|traduction|traducteur|journalisme|journaliste|communication|redaction|redacteur|presse|media|avocat|magistrat|juge|notaire|juriste|law|legis)\b/.test(
      normalized,
    )
  ) {
    return 'letters';
  }

  // Check all field aliases (including Tunisian terms)
  // Build a merged map: FIELD_ALIASES keys + TUNISIAN_TERMS content
  const merged = new Map<FieldAliasKey, readonly string[]>();
  for (const [key, vals] of Object.entries(FIELD_ALIASES)) {
    merged.set(key as FieldAliasKey, vals);
  }
  for (const [field, terms] of Object.entries(TUNISIAN_TERMS)) {
    const existing = merged.get(field as FieldAliasKey) || [];
    merged.set(field as FieldAliasKey, [...existing, ...terms]);
  }

  for (const [field, keywords] of merged) {
    if (
      keywords.some((keyword) => normalized.includes(normalizeText(keyword)))
    ) {
      return field;
    }
  }

  for (const [field, terms] of Object.entries(TUNISIAN_TERMS)) {
    const existing = merged.get(field as FieldAliasKey) || [];
    merged.set(field as FieldAliasKey, [...existing, ...terms]);
  }

  for (const [field, keywords] of merged) {
    for (const keyword of keywords) {
      const normalizedKeyword = normalizeText(keyword);
      if (normalized.includes(normalizedKeyword)) {
        return field;
      }
    }
  }

  // Typo-tolerant fuzzy fallback for short queries (1-3 words)
  const words = normalized.split(/\s+/).filter((w) => w.length > 2);
  if (words.length <= 3) {
    const query = normalized;
    let bestField: FieldAliasKey | null = null;
    let bestScore = 0;
    for (const [field, keywords] of merged) {
      for (const keyword of keywords) {
        const nk = normalizeText(keyword);
        if (nk.length < 3) continue;
        const score = fuzzyMatch(query, nk);
        if (score > bestScore && score > 0.65) {
          bestScore = score;
          bestField = field;
        }
      }
    }
    if (bestField) return bestField;
  }

  return null;
}

export function findProgramsByField<
  T extends {
    program?: string;
    name?: string;
    institution?: string;
    description?: string;
    specialization?: string;
    formula?: string;
    domain?: string;
    bacTypes?: GuideBacType[];
    matchingBac?: GuideBacType;
  },
>(field: FieldAliasKey | string | null, guides: T[], bacType?: string): T[] {
  if (!field) return [];

  const aliases = FIELD_ALIASES[field as FieldAliasKey] || [];

  return guides.filter((program) => {
    const searchableText = normalizeText(`
      ${program.program || ''}
      ${program.name || ''}
      ${program.institution || ''}
      ${program.specialization || ''}
      ${program.description || ''}
      ${program.formula || ''}
      ${getFormulaSearchTerms(program.formula)}
      ${program.domain || ''}
    `);

    const hasKeyword = aliases.some((alias) =>
      searchableText.includes(normalizeText(alias)),
    );

    const supportsBac =
      !bacType ||
      !!program.matchingBac ||
      program.bacTypes?.some((b) =>
        normalizeText(b.type).includes(normalizeText(bacType)),
      );

    return hasKeyword && supportsBac;
  });
}

/**
 * Sub-domain keywords for filtering jobs and skills within a field
 */
const SUB_DOMAIN_KEYWORDS: Record<string, string[]> = {
  medecine: [
    'médecine',
    'medecine',
    'médecin',
    'medecin',
    'doctor',
    'طبيب',
    'طب',
  ],
  pharmacie: ['pharmacie', 'pharmacien', 'pharmacy', 'صيدلة', 'صيدلي'],
  dentaire: ['dentaire', 'dentiste', 'أسنان', 'طبيب أسنان'],
  infirmier: ['infirmier', 'nurse', 'تمريض', 'ممرض'],
  developpeur: [
    'dev',
    'développeur',
    'developpeur',
    'developer',
    'برمجة',
    'مطور',
    'programmeur',
  ],
  cyber: [
    'cyber',
    'sécurité',
    'secu',
    'pentest',
    'hacker',
    'أمن معلومات',
    'أمن سيبراني',
  ],
  data: ['data', 'analyse', 'analyst', 'بيانات', 'تحليل'],
  reseau: ['réseau', 'reseau', 'network', 'شبكات'],
  frontend: ['frontend', 'front-end', 'front', 'ui', 'ux'],
  backend: ['backend', 'back-end', 'back'],
  mobile: ['mobile', 'app', 'ios', 'android', 'تطبيقات'],
  coaching: ['coach', 'coaching', 'تدريب', 'مدرب'],
  kine: ['kiné', 'kine', 'kinésithérapeute', 'kinesitherapeute', 'علاج طبيعي'],
  commerce: ['commerce', 'تجارة'],
  finance: ['finance', 'مالية', 'بنوك'],
  marketing: ['marketing', 'تسويق'],
  design: ['design', 'تصميم', 'graphiste'],
};

/**
 * Detect field from message (REUSABLE helper)
 */
function detectLegacyField(message?: string): string | null {
  if (!message) return null;
  const field = detectField(message);
  if (!field) return null;

  const map: Record<FieldAliasKey, string> = {
    engineering: 'ENGINEERING',
    it: 'IT',
    health: 'HEALTH',
    sport: 'SPORT',
    art: 'DESIGN',
    business: 'BUSINESS',
    letters: 'LANGUAGES',
  };

  return map[field];
}

/** Normalize a field name for comparison */
function normalizeField(fieldName?: string): string {
  return (fieldName || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\/\s]+/g, '')
    .toLowerCase();
}

/** Map a normalized domain key to the canonical field name used in fields.json */
function mapToFieldsJsonField(detectedField: string | null): string | null {
  if (!detectedField) return null;
  const n = normalizeField(detectedField);
  const map: Record<string, string> = {
    it: 'IT',
    tech: 'IT', // tech domain key maps to IT jobs
    sport: 'Sport', // Sport is not in fields.json, we'll handle this virtually
    health: 'Medical / Health',
    business: 'Business / Management',
    economy: 'Business', // maps to jobs.json Business entry
    engineering: 'Engineering',
    design: 'Arts & Design',
    media: 'Media', // not in fields.json
    science: 'Science',
    law: 'Law',
    education: 'Education', // not in fields.json
  };
  return map[n] || null;
}

/** Map a canonical fields.json field name back to our 11-domain key */
function mapToDomainKey(fieldsJsonField: string): string {
  const map: Record<string, string> = {
    IT: 'IT',
    'Medical / Health': 'HEALTH',
    'Business / Management': 'BUSINESS',
    Engineering: 'ENGINEERING',
    'Arts & Design': 'DESIGN',
    Science: 'SCIENCE',
    Law: 'LAW',
    Languages: 'EDUCATION',
    'Social Sciences': 'EDUCATION',
  };
  return map[fieldsJsonField] || fieldsJsonField.toUpperCase();
}

@Injectable()
export class RagService implements OnModuleInit {
  private readonly logger = new Logger(RagService.name);
  private readonly guideData: GuideProgram[];
  private readonly fieldsData: FieldData[];
  private readonly jobsData: JobDomainData[];
  private semanticReady = false;

  async onModuleInit() {
    await this.initSemanticIndex();
  }

  private readonly bacAliases: Record<string, string[]> = {
    math: ['math', 'maths', 'mathematique', 'mathematiques', 'رياضيات'],
    sciences: ['science', 'sciences', 'svt', 'experimental', 'علوم تجريبية'],
    technique: [
      'tech',
      'technique',
      'technologique',
      'العلوم التقنية',
      'تقنية',
    ],
    economie: ['eco', 'economie', 'gestion', 'اقتصاد وتصرف', 'اقتصاد', 'تصرف'],
    informatique: [
      'info',
      'informatique',
      'bac info',
      'علوم الاعلامية',
      'اعلامية',
    ],
    lettres: ['lettres', 'lettre', 'adab', 'litteraire', 'اداب'],
    sport: ['sport', 'sportif', 'رياضة'],
  };

  private readonly bacDatasetMapping: Record<string, string> = {
    SPORT: 'رياضة',
    MATH: 'رياضيات',
    SVT: 'علوم تجريبية',
    ECO: 'اقتصاد وتصرف',
  };

  private readonly fieldAliases: Record<string, string[]> = {
    IT: [
      'informatique',
      'info',
      'it',
      'dev',
      'développement',
      'programmation',
      'web',
      'mobile',
      'data',
      'ai',
      'ia',
      'cyber',
      'cloud',
      'tech',
      'برمجة',
      'اعلامية',
      'إعلامية',
      'معلوماتية',
      'شبكات',
      'أمن معلومات',
      'العلوم المعلوماتية',
      'هندسة نظم المعلومات',
      'الإعلامية',
      'تقنيات الإعلامية',
      'تكنولوجيا المعلومات',
      'علوم وتقنيات المعلومات',
      'المعلومات والاتصالات',
      'تكنولوجيا المعلومات والاتصالات',
      'informatia',
      'informatique de gestion',
      'tic',
      'réseaux',
      'systèmes informatiques',
      'logiciel',
      'software',
      'multimédia',
      'cybersécurité',
      'تطوير',
      'حاسوب',
    ],
    'Medical / Health': [
      'medecine',
      'medecin',
      'medical',
      'sante',
      'pharmacie',
      'infirmier',
      'infirmière',
      'biologie',
      'biologiste',
      'laboratoire',
      'paramedical',
      'soins',
      'طب',
      'صحة',
      'صيدلة',
      'تمريض',
      'بيولوجيا',
    ],
    Engineering: [
      'ingenieur',
      'ingenierie',
      'genie',
      'mecanique',
      'electrique',
      'civil',
      'industriel',
      'production',
      'energie',
      'electronique',
      'هندسة',
      'مهندس',
      'مدني',
      'ميكانيك',
      'كهرباء',
    ],
    'Business / Management': [
      'gestion',
      'business',
      'commerce',
      'marketing',
      'finance',
      'comptabilite',
      'economie',
      'administration',
      'audit',
      'rh',
      'أعمال',
      'إدارة',
      'محاسبة',
      'مالية',
      'تصرف',
      'تجارة',
    ],
    Sport: [
      'sport',
      'sports',
      'activite physique',
      'education physique',
      'entrainement',
      'coaching',
      'kinesitherapie',
      'kine',
      'performance',
      'athletisme',
      'fitness',
      'رياضة',
      'تربية بدنية',
      'تدريب',
      'مدرب',
      'علاج طبيعي',
    ],
    'Arts & Design': [
      'art',
      'design',
      'graphique',
      'architecture',
      'mode',
      'fashion',
      'multimedia',
      'audiovisuel',
      'cinema',
      'musique',
      'beaux-arts',
      'فن',
      'تصميم',
      'عمارة',
      'أزياء',
      'موسيقى',
      'سينما',
    ],
    Languages: [...FIELD_ALIASES.letters],
    'Social Sciences': [...FIELD_ALIASES.letters],
    Science: [
      'science',
      'recherche',
      'laboratoire',
      'chimie',
      'physique',
      'biologie',
      'mathematiques',
      'environnement',
      'agronomie',
      'geologie',
      'علوم',
      'كيمياء',
      'فيزياء',
      'أحياء',
      'رياضيات',
      'بحث',
    ],
    Education: [
      'education',
      'enseignement',
      'formation',
      'pedagogie',
      'professeur',
      'enseignant',
      'maitre',
      'educateur',
      'ecole',
      'universite',
      'تربية',
      'تعليم',
      'أستاذ',
      'مدرس',
      'تكوين',
    ],
    Law: [
      'droit',
      'law',
      'juridique',
      'avocat',
      'justice',
      'notaire',
      'juriste',
      'legal',
      'magistrat',
      'juge',
      'tribunal',
      'قانون',
      'عدالة',
      'محامي',
      'قاضي',
      'محكمة',
      'قضاء',
    ],
    Media: [
      'media',
      'audiovisuel',
      'journalisme',
      'communication',
      'cinema',
      'television',
      'radio',
      'presse',
      'publicite',
      'إعلام',
      'صحافة',
      'اتصال',
      'إذاعة',
      'تلفزة',
      'وسائط',
    ],
    Economy: [
      'economie',
      'economique',
      'macroeconomic',
      'microeconomic',
      'banque',
      'finance',
      'investissement',
      'marché',
      'marche',
      'اقتصاد',
      'مالية',
      'بنوك',
      'استثمار',
      'أسواق',
    ],
  };

  // map normalized bac keys to likely fields in fields.json
  private readonly bacToFields: Record<string, string[]> = {
    informatique: ['IT'],
    math: ['Engineering', 'Science', 'IT'],
    sciences: ['Medical / Health', 'Science', 'Engineering'],
    technique: ['Engineering', 'Arts & Design'],
    economie: ['Business / Management'],
    lettres: [
      'Languages',
      'Law',
      'Social Sciences',
      'Education',
      'Arts & Design',
    ],
    sport: ['Sport', 'Medical / Health', 'Education'],
  };

  private readonly bacToProgramDomains: Record<string, ProgramDomain[]> = {
    informatique: ['tech'],
    math: ['tech', 'engineering'],
    sciences: ['health', 'sport'],
    technique: ['tech', 'art', 'engineering'],
    economie: ['business'],
    lettres: ['letters', 'art'],
    sport: ['sport', 'health'],
  };

  private readonly programDomainKeywords: Record<
    Exclude<ProgramDomain, 'other'>,
    string[]
  > = {
    engineering: [...FIELD_ALIASES.engineering],
    tech: [
      'informatique',
      'informatia',
      'developpement',
      'dev',
      'programmation',
      'reseau',
      'reseaux',
      'it',
      'data',
      'cyber',
      'software',
      'logiciel',
      'web',
      'mobile',
      'ia',
      'ai',
      'intelligence artificielle',
      'technologies informations',
      'اعلامية',
      'إعلامية',
      'معلوماتية',
      'شبكات',
      'برمجة',
      'حاسوب',
      'تكنولوجيا المعلومات',
      'ذكاء اصطناعي',
      'العلوم المعلوماتية',
      'هندسة نظم المعلومات',
      'الإعلامية',
      'تقنيات الإعلامية',
      'تكنولوجيا المعلومات',
      'علوم وتقنيات المعلومات',
      'المعلومات والاتصالات',
      'تكنولوجيا المعلومات والاتصالات',
      'informatique de gestion',
      'tic',
      'systèmes informatiques',
      'multimédia',
      'cybersécurité',
      'تطوير',
    ],
    health: [
      'biologie',
      'sante',
      'medical',
      'paramedical',
      'medecine',
      'pharmacie',
      'dentaire',
      'infirmier',
      'soins',
      'طب',
      'صحة',
      'صيدلة',
      'بيولوجيا',
      'احياء',
      'تمريض',
    ],
    business: [
      'gestion',
      'commerce',
      'finance',
      'marketing',
      'تجارة',
      'أعمال',
      'اعمال',
      'ادارة',
      'إدارة',
      'اقتصاد',
      'تصرف',
      'محاسبة',
      'مالية',
      'تسويق',
      'استثمار',
      'بنوك',
      'business',
      'management',
    ],

    sport: [
      'sport',
      'eps',
      'activite physique',
      'education physique',
      'coaching',
      'kine',
      'رياضة',
      'تربية بدنية',
      'مدرب',
      'تدريب',
    ],
    art: [
      'art',
      'design',
      'architecture',
      'graphisme',
      'mode',
      'cinema',
      'musique',
      'فن',
      'تصميم',
      'عمارة',
      'فنون',
      'multimedia',
      'audiovisuel',
    ],
    letters: [
      'lettres',
      'lettre',
      'langues',
      'langue',
      'linguistique',
      'litterature',
      'francais',
      'anglais',
      'arabe',
      'traduction',
      'journalisme',
      'communication',
      'presse',
      'media',
      'droit',
      'law',
      'آداب',
      'لغات',
      'ترجمة',
      'صحافة',
      'قانون',
      'إعلام',
      'أدب',
      'أدبية',
    ],
  };

  constructor(
    private readonly intentDetector: IntentDetectorService,
    private readonly profileFilter: ProfileFilterService,
    private readonly vectorStore: VectorStoreService,
  ) {
    this.guideData = this.loadGuideData();
    this.fieldsData = this.loadFieldsData();
    this.jobsData = this.loadJobsData();
  }

  private loadGuideData(): GuideProgram[] {
    try {
      const filePath = path.join(process.cwd(), 'data', 'guide.json');
      const fileContent = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(fileContent);
    } catch (error) {
      this.logger.error('Failed to load guide.json', error);
      return [];
    }
  }

  private loadFieldsData(): FieldData[] {
    const candidates = [
      path.join(process.cwd(), 'data', 'fields.json'),
      path.join(process.cwd(), 'lib', 'data', 'fields.json'),
      path.join(__dirname, '..', '..', '..', 'lib', 'data', 'fields.json'),
    ];

    for (const filePath of candidates) {
      try {
        if (!fs.existsSync(filePath)) continue;
        const fileContent = fs.readFileSync(filePath, 'utf-8');
        const parsed: FieldsJsonData = JSON.parse(fileContent);
        return parsed.fields || [];
      } catch (error) {
        this.logger.error(`Failed to load fields.json from ${filePath}`, error);
      }
    }

    return [];
  }

  private loadJobsData(): JobDomainData[] {
    try {
      const filePath = path.join(process.cwd(), 'data', 'jobs.json');
      if (!fs.existsSync(filePath)) return [];
      const fileContent = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(fileContent);
    } catch (error) {
      this.logger.error('Failed to load jobs.json', error);
      return [];
    }
  }

  async initSemanticIndex(): Promise<void> {
    this.semanticReady = true;
    this.logger.log(
      `RAG Service ready: ${this.guideData.length} programs, ${this.jobsData.length} job domains`,
    );
  }

  /**
   * Get the main recommendation based on query.
   */
  async getRecommendations(query: RagQuery): Promise<RagResult> {
    const {
      message = '',
      bacType,
      score,
      limit = 10,
      interest,
    } = query;

    const detectedField = detectField(message);
    const effectiveInterest = interest || detectedField || 'tech';
    let fieldData: FieldData | null = null;
    let jobs: JobData[] = [];
    let programs: RankedProgram[] = [];

    // 1. Find field data
    fieldData = this.findFieldData(effectiveInterest);

    // 2. Get jobs
    // Map interest/domain to jobs.json field key
    const jobsFieldKey = this.mapInterestToJobsKey(
      effectiveInterest,
      detectedField,
    );
    if (jobsFieldKey) {
      jobs = this.getJobsByField(jobsFieldKey);
    }

    // 3. Score & rank programs
    const guides = this.filterAndRankPrograms(
      message,
      bacType,
      score,
      detectedField,
    );

    // Apply limit  
    programs = guides.slice(0, limit);

    // Filter by interest-based domain when explicit interest is provided
    // Uses inferProgramDomain for programs without a domain field
    if (interest && guides.length > 0) {
      const interestLower = interest.toLowerCase();
      const validProgramDomains = ['tech', 'health', 'business', 'sport', 'art', 'engineering', 'letters'];
      if (validProgramDomains.includes(interestLower)) {
        programs = programs.filter(p => {
          const programDomain = p.domain 
            ? (p.domain as string).toLowerCase() 
            : this.inferProgramDomain(p);
          return programDomain === interestLower;
        });
      }
    }

    // Apply limit to jobs
    if (limit && jobs.length > limit) {
      jobs = jobs.slice(0, limit);
    }

    return {
      bacType,
      score,
      field: fieldData ?? undefined,
      jobs,
      programs,
    };
  }

  /**
   * Find field data by interest name, or fallback to message detection.
   */
  private findFieldData(interest: string): FieldData | null {
    const field = this.fieldsData.find(
      (f) => f.field.toLowerCase() === interest.toLowerCase(),
    );
    return field || null;
  }

  /**
   * Map interest/domain to jobs.json field key.
   */
  private mapInterestToJobsKey(
    interest: string,
    detectedField?: string | null,
  ): string | null {
    const fieldKey = detectedField || interest;

    // Direct mapping from our field detectors to jobs.json field names
    const fieldToJobsKey: Record<string, string> = {
      it: 'IT',
      tech: 'IT',
      health: 'Medical / Health',
      medical: 'Medical / Health',
      business: 'Business / Management',
      economy: 'Business',
      engineering: 'Engineering',
      art: 'Arts & Design',
      design: 'Arts & Design',
      sport: 'Sport',
      media: 'Media',
      science: 'Science',
      law: 'Law',
      languages: 'Languages',
      letters: 'Languages',
      education: 'Education',
    };

    return fieldToJobsKey[fieldKey] || fieldKey.toUpperCase() || null;
  }

  /**
   * Get jobs by field key (matches jobs.json field names).
   */
  getJobsByField(fieldKey: string): JobData[] {
    const normalizedKey = fieldKey.toUpperCase();

    // Try exact match first
    const domain = this.jobsData.find(
      (d) => d.field.toUpperCase() === normalizedKey,
    );
    if (domain) return domain.jobs;

    // Try fuzzy match: field key appears in target field name
    for (const d of this.jobsData) {
      if (d.field.toUpperCase().includes(normalizedKey)) {
        return d.jobs;
      }
    }

    // Try aliases: map common field key variants to jobs.json field names
    const fieldAliasMap: Record<string, string> = {
      'ECONOMY': 'Business',
      'TECH': 'IT',
      'TECHNOLOGY': 'IT',
      'MEDICAL': 'IT',
      'HEALTH': 'Medical / Health',
      'ECO': 'Business',
      'BUS': 'Business',
      'ENG': 'Engineering',
      'SCI': 'Science',
      'LAW': 'Law',
      'EDU': 'Education',
    };

    const aliasTarget = fieldAliasMap[normalizedKey];
    if (aliasTarget) {
      // Try exact match on alias target
      const aliasDomain = this.jobsData.find(
        (d) => d.field.toUpperCase() === aliasTarget.toUpperCase(),
      );
      if (aliasDomain) return aliasDomain.jobs;
    }

    return [];
  }

  /**
   * Get jobs filtered by both field and student profile.
   */
  getJobsByFieldAndProfile(
    fieldKey: string,
    profile: { bacType?: string; interest?: string; language?: string },
  ): JobData[] {
    const jobs = this.getJobsByField(fieldKey);
    if (!jobs || jobs.length === 0) return [];

    // Apply profile filter
    if (profile.bacType && profile.interest) {
      const allowed = this.profileFilter.isDomainAllowed(
        profile.interest,
        profile.bacType,
      );
      if (!allowed) return [];
    }

    return jobs;
  }

  /**
   * Rank programs by relevance to detected field and score match.
   */
  private filterAndRankPrograms(
    message: string,
    bacType?: string,
    score?: number,
    detectedField?: string | null,
  ): RankedProgram[] {
    let programs = this.guideData;

    // Filter by bac type if provided
    // NOTE: prefer domain-based filtering but allow programs that explicitly
    // declare support for the given bac in their `bacTypes` to survive the
    // filter. This avoids removing valid programs when domain inference
    // doesn't match noisy or multilingual titles (e.g. medical programs
    // with Arabic names).
    if (bacType) {
      const bacKey = this.normalizeBacType(bacType);
      const allowedDomains = this.bacToProgramDomains[bacKey] || [];

      if (allowedDomains.length > 0) {
        programs = programs.filter((p) => {
          const programDomain = p.domain
            ? (p.domain as string).toLowerCase()
            : this.inferProgramDomain(p);

          // Keep if domain matches allowed domains
          const domainMatch = allowedDomains.some((d) => programDomain.includes(d));

          if (domainMatch) return true;

          // Also keep if the program explicitly lists a matching bac type
          if (p.bacTypes && p.bacTypes.length > 0) {
            const normalizedTarget = normalizeText(bacType);
            const normalizedKey = bacKey;
            const hasMatchingBac = p.bacTypes.some((b) => {
              const entry = normalizeText(b.type || '');
              return (
                entry.includes(normalizedTarget) ||
                entry.includes(normalizedKey) ||
                normalizedTarget.includes(entry)
              );
            });
            if (hasMatchingBac) return true;
          }

          return false;
        });
      }
    }

    // Filter by detected field
    if (detectedField) {
      // Map FieldAliasKey (e.g. 'it', 'engineering') to ProgramDomain (e.g. 'tech', 'engineering')
      const fieldAliasToDomain: Record<string, string> = {
        'it': 'tech',
        'engineering': 'engineering',
        'health': 'health',
        'sport': 'sport',
        'art': 'art',
        'business': 'business',
        'letters': 'letters',
      };
      const domainKey = fieldAliasToDomain[detectedField] || detectedField;

      const fieldKeywords =
        this.programDomainKeywords[
          domainKey as keyof typeof this.programDomainKeywords
        ];

      if (fieldKeywords && fieldKeywords.length > 0) {
        programs = programs.filter((p) => {
          const searchableText = normalizeText(
            `${p.program || ''} ${p.name || ''} ${p.institution || ''} ${p.specialization || ''} ${p.description || ''} ${p.formula || ''} ${getFormulaSearchTerms(p.formula)}`,
          );
          return fieldKeywords.some((keyword) =>
            searchableText.includes(normalizeText(keyword)),
          );
        });
      }
    }

    // Rank by score match
    // For each program, infer its domain (from program.domain if available, otherwise by keyword matching)
    const ranked = programs
      .map((program) => {
        const inferredDomain = program.domain
          ? (program.domain as string).toLowerCase()
          : this.inferProgramDomain(program);
        const matchingBac = this.findMatchingBac(program, bacType);
        const admissionLevel = score
          ? this.classifyAdmission(score, matchingBac?.lastScore ?? undefined)
          : 'possible';
        const admissionGap = score && matchingBac?.lastScore
          ? score - matchingBac.lastScore
          : 0;

        let rankScore = 0;

        // Boost if bac type matches
        if (
          bacType &&
          matchingBac &&
          this.isBacMatch(matchingBac, bacType)
        ) {
          rankScore += 100;
        }

        // Boost for safe admission
        if (admissionLevel === 'safe') rankScore += 50;
        else if (admissionLevel === 'possible') rankScore += 25;

        // Boost for keyword matches in title/description
        const text = `${program.program || ''} ${program.name || ''} ${program.institution || ''} ${program.specialization || ''}`;
        const normalizedText = normalizeText(text);

        if (detectedField) {
          // Map FieldAliasKey to ProgramDomain
          const fieldAliasToDomain: Record<string, string> = {
            'it': 'tech',
            'engineering': 'engineering',
            'health': 'health',
            'sport': 'sport',
            'art': 'art',
            'business': 'business',
            'letters': 'letters',
          };
          const domainKey = fieldAliasToDomain[detectedField] || detectedField;
          const fieldKeywords =
            this.programDomainKeywords[
              domainKey as keyof typeof this.programDomainKeywords
            ] || [];
          const matchedKeywords = fieldKeywords.filter((k) =>
            normalizedText.includes(normalizeText(k)),
          );
          rankScore += matchedKeywords.length * 10;
        }

        return {
          ...program,
          domain: inferredDomain as ProgramDomain,
          matchingBac,
          admissionLevel,
          admissionGap,
          rankScore,
          matchedKeywords: [],
        };
      })
      .sort((a, b) => b.rankScore - a.rankScore);

    return ranked;
  }

  /**
   * Normalize bac type string for matching.
   */
  private normalizeBacType(bacType: string): string {
    const normalized = normalizeText(bacType);
    for (const [key, aliases] of Object.entries(this.bacAliases)) {
      if (
        key === normalized ||
        aliases.some((a) => normalizeText(a) === normalized)
      ) {
        return key;
      }
    }
    return normalizeText(bacType);
  }

  /**
   * Infer program domain from its metadata.
   */
  private inferProgramDomain(program: GuideProgram): string {
    const text = normalizeText(
      `${program.program || ''} ${program.name || ''} ${program.institution || ''} ${program.specialization || ''} ${program.description || ''} ${program.formula || ''} ${getFormulaSearchTerms(program.formula)}`,
    );

    for (const [domain, keywords] of Object.entries(
      this.programDomainKeywords,
    )) {
      if (keywords.some((k) => text.includes(normalizeText(k)))) {
        return domain;
      }
    }
    return 'other';
  }

  /**
   * Find matching bac entry for a program.
   */
  private findMatchingBac(
    program: GuideProgram,
    bacType?: string,
  ): GuideBacType | undefined {
    if (!bacType) {
      // Return first available bac entry
      return program.bacTypes?.[0];
    }

    const normalizedBac = normalizeText(bacType);
    const normalizedBacKey = this.normalizeBacType(bacType);
    const candidateBacTerms = [
      normalizedBac,
      normalizedBacKey,
      ...(this.bacAliases[normalizedBacKey] || []).map((alias) =>
        normalizeText(alias),
      ),
      normalizeText(this.bacDatasetMapping[bacType.toUpperCase()] || ''),
    ].filter(Boolean);

    return program.bacTypes?.find((b) => {
      const normalizedEntry = normalizeText(b.type);
      return candidateBacTerms.some(
        (term) =>
          normalizedEntry.includes(term) || term.includes(normalizedEntry),
      );
    });
  }

  /**
   * Check if a bac entry matches the given bac type.
   */
  private isBacMatch(bacEntry: GuideBacType, bacType: string): boolean {
    const normalizedEntry = normalizeText(bacEntry.type);
    const normalizedBac = normalizeText(bacType);
    const normalizedBacKey = this.normalizeBacType(bacType);
    const candidateBacTerms = [
      normalizedBac,
      normalizedBacKey,
      ...(this.bacAliases[normalizedBacKey] || []).map((alias) =>
        normalizeText(alias),
      ),
      normalizeText(this.bacDatasetMapping[bacType.toUpperCase()] || ''),
    ].filter(Boolean);
    return candidateBacTerms.some(
      (term) => normalizedEntry.includes(term) || term.includes(normalizedEntry),
    );
  }

  /**
   * Classify admission level based on student score vs program's last score.
   */
  classifyAdmission(
    studentScore: number,
    lastScore?: number,
  ): AdmissionLevel {
    if (lastScore === undefined || lastScore === null) return 'possible';
    if (studentScore >= lastScore + 5) return 'safe';
    if (studentScore >= lastScore - 5) return 'possible';
    return 'impossible';
  }

  /**
   * Get keyword matches for a message against program keywords.
   */
  private getKeywordMatches(
    message: string,
    field: string,
  ): string[] {
    const normalizedMessage = normalizeText(message);
    const keywords =
      this.programDomainKeywords[
        field as keyof typeof this.programDomainKeywords
      ] || [];

    return keywords.filter((k) =>
      normalizedMessage.includes(normalizeText(k)),
    );
  }

  // Additional utility methods
  getGuideData(): GuideProgram[] {
    return this.guideData;
  }

  detectDomainScore(message: string): { domain: string; score: number }[] {
    const results: { domain: string; score: number }[] = [];
    const normalizedMessage = normalizeText(message);

    for (const [domain, keywords] of Object.entries(
      this.programDomainKeywords,
    )) {
      const matchCount = keywords.filter((k) =>
        normalizedMessage.includes(normalizeText(k)),
      ).length;
      if (matchCount > 0) {
        results.push({ domain, score: matchCount });
      }
    }

    return results.sort((a, b) => b.score - a.score);
  }
}
