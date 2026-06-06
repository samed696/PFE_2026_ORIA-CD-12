import { Injectable, Logger } from '@nestjs/common';
import { OllamaConfigService } from '../common/services/ollama-config.service';
import { AiMemory, AiService } from './ai.service';
import {
  IntentDetectorService,
  AdvisorIntent,
} from './intent-detector.service';
import { SafetyRulesService } from './safety-rules.service';
import { ResponseBuilderService } from './response-builder.service';
import {
  FIELD_ALIASES,
  RagService,
  FieldData,
  JobData,
  RankedProgram,
  detectField,
  normalizeText,
  getFormulaSearchTerms,
} from './rag.service';
import { MemoryService, ConversationMemory } from './memory.service';
import { FollowupGenerator } from '../ai/generators/followup.generator';
import { DynamicRoadmapService } from './services/dynamic-roadmap.service';
import {
  Domain,
  DomainMatcherService,
} from './services/domain-matcher.service';
import { OrientationDatasetService } from './services/orientation-dataset.service';
import * as fs from 'fs';
import * as path from 'path';

type ConversationMessage = { role: 'user' | 'assistant'; content: string };

type StudentData = {
  name?: string;
  bacType?: string;
  score?: number;
  bacAverage?: number;
  FG?: number;
  selectedFiliere?: string;
  language?: 'fr' | 'ar';
  interest?: string;
  difficulty?: 'easy' | 'challenge';
  preferredDomain?: string;
  refinedDomain?: string;
  journeyStep?:
    | 'identify_interest'
    | 'refine_domain'
    | 'suggest_options'
    | 'give_decision';
  rejectedDomains?: string[];
  lastQuestionsAsked?: string[];
};

type FullFieldData = {
  field: string;
  keywords?: string[];
  programs: string[];
  possible_jobs: string[];
  required_skills: {
    technical_skills: string[];
    soft_skills: string[];
    tools_and_technologies: string[];
  };
  demand_in_tunisia: string;
  future_outlook: string;
  unemployment_risk: string;
  recommended: boolean;
  reason: string;
};

function detectLanguage(message: string): 'fr' | 'ar' {
  return /[\u0600-\u06FF]/.test(message) ? 'ar' : 'fr';
}

// ============================================================
// PART 1 — cleanMessage()
// Removes: (mon score: xxx), question marks, punctuation,
// extra whitespace
// IMPORTANT: DOES NOT strip accents (preserves é, è, ê, etc.)
// ============================================================
function cleanMessage(raw: string): string {
  const m = raw
    // Remove complete (mon score: XXX) / (score:xxx) etc
    .replace(/\([^)]*(?:score|note|moyenne|معدل)[^)]*\)/gi, '')
    // Remove incomplete score parens: (mon sc...), (mon scor... etc
    .replace(/\([^)]*mon\s+sc[^)]*/gi, ' ')
    .replace(/\([^)]*sc[^)]*/gi, ' ')
    // Remove standalone score/number patterns
    .replace(/(?:score|note|moyenne|معدل)\s*[:\\-]*\s*\d*/gi, '')
    // Remove question marks
    .replace(/[؟?]+/g, '')
    // Remove punctuation but KEEP accented letters (Unicode letters)
    .replace(/[^\p{L}\p{N}\s\/\\-]/gu, ' ')
    // Normalize whitespace
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  // NOTE: Do NOT strip accents — keep génie, mécanique, ingénieur intact

  return m;
}

// ============================================================
// DOMAIN KEYWORDS — clean, non-overlapping, priority-ready
// HEALTH keywords are comprehensive to prevent falling through
// LETTRES/LANGUAGES are separate from ART
// ENGINEERING has BOTH accented and unaccented forms
// ============================================================
const DOMAIN_KEYWORDS: Record<string, string[]> = {
  HEALTH: [
    'medecine',
    'médecine',
    'médecin',
    'medical',
    'sante',
    'santé',
    'pharmacie',
    'pharmacien',
    'infirmier',
    'infirmiere',
    'soignant',
    'biologie',
    'biologiste',
    'paramedical',
    'paramédical',
    'dentaire',
    'dentiste',
    'veterinaire',
    'vétérinaire',
    'hopital',
    'hôpital',
    'clinique',
    'diagnostic',
    'chirurgie',
    'anesthesie',
    'radiologie',
    'laboratoire medical',
    'kine',
    'kiné',
    'kinésithérapeute',
    'kinesitherapeute',
    'kinésithérapie',
    'soins',
    'patient',
    'urgences',
    'sang',
    'traitement',
    'طب',
    'صحة',
    'صيدلة',
    'تمريض',
    'بيولوجيا',
    'علاج',
    'مستشفى',
    'ممرض',
    'طبيب',
    'صيدلي',
    'مخبر',
    'تشخيص',
  ],
  ENGINEERING: [
    'ingenieur',
    'ingénieur',
    'ingenierie',
    'ingénierie',
    'genie',
    'génie',
    'mecanique',
    'mécanique',
    'electrique',
    'électrique',
    'electronique',
    'électronique',
    'civil',
    'industriel',
    'production',
    'maintenance',
    'electromecanique',
    'électromécanique',
    'mines',
    'ponts',
    'geophysique',
    'géophysique',
    'petrole',
    'pétrole',
    'energie',
    'énergie',
    'automatique',
    'robotique',
    'technologie',
    'technology',
    'هندسة',
    'مهندس',
    'مدني',
    'ميكانيك',
    'كهرباء',
    'إلكترونيك',
    'طاقة',
    'إنتاج',
    'صناعي',
  ],
  SPORT: [
    'sport',
    'sportif',
    'sportive',
    'coaching',
    'coach',
    'fitness',
    'activite physique',
    'activité physique',
    'eps',
    'education physique',
    'éducation physique',
    'entrainement',
    'entraînement',
    'performance sportive',
    'athlete',
    'athlète',
    'football',
    'basket',
    'tennis',
    'رياضة',
    'الرياضة',
    'بدنية',
    'تربية بدنية',
    'تدريب',
    'مدرب',
    'علاج طبيعي',
    'لياقة',
  ],
  LAW: [
    'droit',
    'avocat',
    'juridique',
    'justice',
    'notaire',
    'magistrat',
    'juge',
    'tribunal',
    'juriste',
    'legal',
    'contentieux',
    'loi',
    'reglementation',
    'réglementation',
    'compliance',
    'قانون',
    'عدالة',
    'محامي',
    'قاضي',
    'محكمة',
    'قضاء',
    'موثق',
    'عدلي',
  ],
  LANGUAGES: [
    'lettres',
    'lettre',
    'litterature',
    'littérature',
    'langues',
    'langue',
    'traduction',
    'traducteur',
    'communication',
    'journalisme',
    'journaliste',
    'redacteur',
    'rédacteur',
    'redaction',
    'rédaction',
    'enseignement',
    'enseignant',
    'professeur',
    'anglais',
    'francais',
    'français',
    'arabe',
    'espagnol',
    'allemand',
    'italien',
    'adab',
    'litteraire',
    'littéraire',
    'ترجمة',
    'لغات',
    'لغة',
    'أدب',
    'آداب',
    'كتابة',
    'تحرير',
    'إعلام',
    'صحافة',
    'اتصال',
  ],
  BUSINESS: [
    'business',
    'gestion',
    'commerce',
    'finance',
    'marketing',
    'economie',
    'économie',
    'comptabilité',
    'comptabilite',
    'management',
    'administration',
    'ressources humaines',
    'rh',
    'logistique',
    'supply chain',
    'audit',
    'banque',
    'assurance',
    'bourse',
    'trading',
    'entrepreneur',
    'startup',
    'investissement',
    'إدارة',
    'تجارة',
    'أعمال',
    'محاسبة',
    'مالية',
    'تصرف',
    'اقتصاد',
    'تسويق',
    'استثمار',
    'بنوك',
  ],
  ART: [
    'art',
    'arts',
    'design',
    'architecture',
    'architecte',
    'musique',
    'theatre',
    'theâtre',
    'cinema',
    'cinéma',
    'arts plastiques',
    'dessin',
    'graphisme',
    'graphique',
    'mode',
    'fashion',
    'decoration',
    'décoration',
    'création',
    'creation',
    'artistique',
    'فن',
    'فنون',
    'تصميم',
    'عمارة',
    'موسيقى',
    'سينما',
    'مسرح',
    'جرافيك',
    'أزياء',
  ],
  IT: [
    'informatique',
    'informatia',
    'dev',
    'développement',
    'programmation',
    'software',
    'logiciel',
    'reseau',
    'réseau',
    'reseaux',
    'réseaux',
    'cyber',
    'cybersecurite',
    'cybersécurité',
    'data',
    'ia',
    'ai',
    'intelligence artificielle',
    'web',
    'mobile',
    'cloud',
    'devops',
    'fullstack',
    'frontend',
    'backend',
    'back-end',
    'front-end',
    'code',
    'coding',
    'programmeur',
    'developer',
    'it',
    'tech',
    'برمجة',
    'اعلامية',
    'معلوماتية',
    'شبكات',
    'أمن معلومات',
    'تطوير',
    'حاسوب',
    'تكنولوجيا',
    'تقنية',
    'التقنية',
    'ذكاء اصطناعي',
    'بيانات',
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
  ],
};

// ============================================================
// PART 4 — detectDomain() with PRIORITY ORDER
// Priority: HEALTH > ENGINEERING > SPORT > LAW > LANGUAGES
//           > BUSINESS > ART > IT
// ENGINEERING is BEFORE SPORT to fix "école d'ingénieur" bug
// First match wins (stop on first found)
// ============================================================
function detectDomain(message?: string): string | null {
  if (!message) return null;
  const aliasField = detectField(message);
  if (aliasField) {
    const map: Record<string, string> = {
      engineering: 'ENGINEERING',
      it: 'IT',
      health: 'HEALTH',
      sport: 'SPORT',
      art: 'ART',
      business: 'BUSINESS',
      letters: 'LANGUAGES',
    };
    const mapped = map[aliasField];
    if (mapped) return mapped;
  }

  const cleaned = cleanMessage(message);
  if (!cleaned) return null;

  const PRIORITY_ORDER = [
    'HEALTH',
    'ENGINEERING',
    'SPORT',
    'LAW',
    'IT',
    'BUSINESS',
    'ART',
    'LANGUAGES',
  ];

  for (const domain of PRIORITY_ORDER) {
    const keywords = DOMAIN_KEYWORDS[domain] || [];
    for (const kw of keywords) {
      const normalizedKw = normalizeText(kw);
      const normalizedMsg = normalizeText(cleaned);
      if (normalizedMsg.includes(normalizedKw)) {
        return domain;
      }
    }
  }

  return null;
}

/** Map domain key to interest string — FIXED so LANGUAGES ≠ 'art' */
function domainToInterest(domain: string | null): string | undefined {
  if (!domain) return undefined;
  const map: Record<string, string> = {
    HEALTH: 'health',
    SPORT: 'sport',
    LAW: 'law',
    LANGUAGES: 'languages',
    BUSINESS: 'business',
    ENGINEERING: 'engineering',
    ART: 'art',
    IT: 'tech',
    SCIENCE: 'science',
    EDUCATION: 'education',
    MEDIA: 'media',
    ECONOMY: 'business',
  };
  return map[domain];
}

function domainToBroadKey(domain: Domain | null): string | null {
  if (!domain) return null;
  const haystack = normalizeText(
    `${domain.field} ${domain.category || ''} ${(domain.aliases || []).join(' ')} ${(
      domain.education || []
    ).join(' ')}`,
  );

  if (
    /\b(cyber|frontend|backend|devops|cloud|data|ai|machine learning|informatique|development)\b/i.test(
      haystack,
    ) ||
    /(اعلامية|الإعلامية|تطوير|شبكات|معلوماتية)/.test(haystack)
  ) {
    return 'IT';
  }
  if (/(medical|health|sant|médecine|medecine|pharmacie|طب|صحة|صيدلة)/i.test(haystack)) {
    return 'HEALTH';
  }
  if (/(business|management|commerce|finance|marketing|gestion)/i.test(haystack)) {
    return 'BUSINESS';
  }
  if (/(sport|coaching|رياضة)/i.test(haystack)) return 'SPORT';
  if (/(art|design|architecture|فن|تصميم)/i.test(haystack)) return 'ART';
  if (/(law|droit|avocat|قانون)/i.test(haystack)) return 'LAW';
  if (/(langue|translation|journalisme|media|ترجمة|لغات|صحافة)/i.test(haystack)) {
    return 'LANGUAGES';
  }
  if (/(engineering|génie|genie|مهندس|هندسة)/i.test(haystack)) {
    return 'ENGINEERING';
  }

  return null;
}

/** Map domain key to human-readable label */
/** Strip parenthesised duration codes and normalise program/institution names */
function cleanName(raw: string | undefined | null): string {
  if (!raw) return '';
  let s = raw
    .normalize('NFKC')
    .replace(/[‌‍‎‏]/g, '')       // zero-width joiners / markers
    .replace(/\(أمد\)|\(أمد\)|\(امد\)/g, '')
    .replace(/\([^)]*\)/g, (m) => {
      const inner = m.slice(1, -1);
      // Keep location info like (جامعة تونس) but strip duration codes
      if (/^(أمد|امد|مد|سنة|سنوات|3|2)\b/i.test(inner)) return '';
      if (/^\d+\s*(سنة|سنوات|أمد|امد)/i.test(inner)) return '';
      return m; // keep university names
    })
    .replace(/\s+/g, ' ')
    .trim();
  return s;
}

function domainLabel(domain: string | null, lang: 'fr' | 'ar'): string {
  if (!domain) return '';
  const fr: Record<string, string> = {
    HEALTH: 'Santé / Médical',
    SPORT: 'Sport',
    LAW: 'Droit',
    LANGUAGES: 'Lettres / Langues',
    BUSINESS: 'Business / Gestion',
    ENGINEERING: 'Génie / Ingénierie',
    ART: 'Arts & Design',
    IT: 'Informatique / Tech',
    SCIENCE: 'Sciences',
    EDUCATION: 'Éducation',
    MEDIA: 'Média',
    ECONOMY: 'Économie',
  };
  const ar: Record<string, string> = {
    HEALTH: 'صحة / طب',
    SPORT: 'رياضة',
    LAW: 'قانون',
    LANGUAGES: 'آداب / لغات',
    BUSINESS: 'إدارة / أعمال',
    ENGINEERING: 'هندسة',
    ART: 'فنون / تصميم',
    IT: 'إعلامية / تكنولوجيا',
    SCIENCE: 'علوم',
    EDUCATION: 'تربية / تعليم',
    MEDIA: 'إعلام',
    ECONOMY: 'اقتصاد',
  };
  return lang === 'ar' ? ar[domain] || domain : fr[domain] || domain;
}

/** Domain-specific follow-up questions */
const DOMAIN_FOLLOWUPS: Record<string, { ar: string[]; fr: string[] }> = {
  ART: {
    ar: [
      'تحب design graphique ولا architecture؟',
      'تحب création ولا multimédia؟',
      'تحب رسم ولا تصميم رقمي؟',
    ],
    fr: [
      'Tu préfères design graphique ou architecture ?',
      'Création ou multimédia ?',
      'Dessin ou design numérique ?',
    ],
  },
  SPORT: {
    ar: [
      'تحب coaching ولا rééducation؟',
      'تحب منافسة ولا fitness؟',
      'تدريب فردي ولا جماعي؟',
    ],
    fr: [
      'Tu préfères coaching ou rééducation ?',
      'Compétition ou fitness ?',
      'Entraînement individuel ou collectif ?',
    ],
  },
  HEALTH: {
    ar: [
      'تحب contact مع المرضى ولا مختبر؟',
      'تحب médecine ولا paramédical؟',
      'مستشفى ولا عيادة خاصة؟',
    ],
    fr: [
      'Tu préfères contact patients ou laboratoire ?',
      'Médecine ou médical ?',
      'Hôpital ou clinique privée ?',
    ],
  },
  IT: {
    ar: [
      'تحب web ولا data؟',
      'تحب frontend ولا backend؟',
      'تطوير ولا أمن معلومات؟',
    ],
    fr: [
      'Tu préfères web ou data ?',
      'Frontend ou backend ?',
      'Développement ou cybersécurité ?',
    ],
  },
  LAW: {
    ar: [
      'تحب avocat ولا مستشار قانوني؟',
      'تحب قانون خاص ولا عام؟',
      'محامي ولا موثق؟',
    ],
    fr: [
      'Tu préfères avocat ou conseiller juridique ?',
      'Droit privé ou public ?',
      'Avocat ou notaire ?',
    ],
  },
  LANGUAGES: {
    ar: ['تحب ترجمة ولا تدريس؟', 'تحب صحافة ولا تحرير؟', 'كتابة ولا تواصل؟'],
    fr: [
      'Tu préfères traduction ou enseignement ?',
      'Journalisme ou rédaction ?',
      'Communication ou littérature ?',
    ],
  },
  BUSINESS: {
    ar: [
      'تحب finance ولا marketing؟',
      'تحب محاسبة ولا إدارة؟',
      'شركة خاصة ولا بنك؟',
    ],
    fr: [
      'Tu préfères finance ou marketing ?',
      'Comptabilité ou gestion ?',
      'Entreprise privée ou banque ?',
    ],
  },
  ENGINEERING: {
    ar: [
      'تحب mécanique ولا électrique؟',
      'تحب مدني ولا صناعي؟',
      'تصميم ولا صيانة؟',
    ],
    fr: [
      'Tu préfères mécanique ou électrique ?',
      'Civil ou industriel ?',
      'Conception ou maintenance ?',
    ],
  },
  EDUCATION: {
    ar: [
      'تحب تدريس أساسي ولا ثانوي؟',
      'تكوين مهني ولا أكاديمي؟',
      'تعليم عمومي ولا خصوصي؟',
    ],
    fr: [
      'Tu préfères enseignement primaire ou secondaire ?',
      'Formation pro ou académique ?',
      'Public ou privé ?',
    ],
  },
  SCIENCE: {
    ar: ['تحب كيمياء ولا بيولوجيا؟', 'تحب بحث ولا تطبيق؟', 'مخبر ولا ميدان؟'],
    fr: [
      'Tu préfères chimie ou biologie ?',
      'Recherche ou application ?',
      'Laboratoire ou terrain ?',
    ],
  },
  MEDIA: {
    ar: [
      'تحب صحافة ولا إعلام سمعي بصري؟',
      'إذاعة ولا تلفزة؟',
      'كتابة ولا إنتاج؟',
    ],
    fr: [
      'Tu préfères journalisme ou audiovisuel ?',
      'Radio ou télévision ?',
      'Écriture ou production ?',
    ],
  },
  ECONOMY: {
    ar: [
      'تحب بنوك ولا أسواق مالية؟',
      'تحب اقتصاد كلي ولا جزئي؟',
      'تحليل ولا استثمار؟',
    ],
    fr: [
      'Tu préfères banque ou marchés financiers ?',
      'Macroéconomie ou microéconomie ?',
      'Analyse ou investissement ?',
    ],
  },
};

// ============================================================
// SANTIZED JOBS per domain (hardcoded fallbacks)
// LETTRES jobs MUST be: traducteur, enseignant, journaliste, etc.
// HEALTH jobs MUST be medical only
// ENGINEERING jobs MUST be civil, mécanique, électrique, industriel
// ============================================================
const DOMAIN_JOBS: Record<
  string,
  {
    title: string;
    description: string;
    skills: string[];
    demand: string;
    unemployment_rate: number;
  }[]
> = {
  LANGUAGES: [
    {
      title: 'Traducteur',
      description: 'Traduction de textes entre plusieurs langues',
      skills: [
        'Maîtrise linguistique',
        'Rédaction',
        'Recherche terminologique',
      ],
      demand: 'Medium',
      unemployment_rate: 8,
    },
    {
      title: 'Enseignant',
      description:
        'Enseignement des langues dans des établissements scolaires ou centres',
      skills: ['Pédagogie', 'Communication', 'Patience'],
      demand: 'High',
      unemployment_rate: 5,
    },
    {
      title: 'Journaliste',
      description: "Rédaction d'articles, reportages et enquêtes pour médias",
      skills: ['Rédaction', 'Investigation', 'Communication'],
      demand: 'Medium',
      unemployment_rate: 10,
    },
    {
      title: 'Rédacteur',
      description: 'Création de contenu écrit pour divers supports',
      skills: ['Écriture', 'Synthèse', 'Créativité'],
      demand: 'Medium',
      unemployment_rate: 7,
    },
    {
      title: 'Chargé de communication',
      description: 'Gestion de la communication interne et externe',
      skills: ['Communication', 'Rédaction', 'Relation publique'],
      demand: 'High',
      unemployment_rate: 6,
    },
  ],
  HEALTH: [
    {
      title: 'Médecin',
      description: 'Soins médicaux et diagnostic des patients',
      skills: ['Diagnostic', 'Soins cliniques', 'Empathie'],
      demand: 'High',
      unemployment_rate: 2,
    },
    {
      title: 'Pharmacien',
      description: 'Délivrance de médicaments et conseil pharmaceutique',
      skills: ['Pharmacologie', 'Conseil', 'Gestion'],
      demand: 'High',
      unemployment_rate: 3,
    },
    {
      title: 'Infirmier',
      description: 'Soins infirmiers et suivi des patients',
      skills: ['Soins', 'Suivi patient', "Travail d'équipe"],
      demand: 'High',
      unemployment_rate: 4,
    },
    {
      title: 'Biologiste médical',
      description: 'Analyses biologiques en laboratoire',
      skills: ['Analyse', 'Biologie', 'Précision'],
      demand: 'Medium',
      unemployment_rate: 5,
    },
    {
      title: 'Kinésithérapeute',
      description: 'Rééducation fonctionnelle des patients',
      skills: ['Rééducation', 'Anatomie', 'Suivi'],
      demand: 'High',
      unemployment_rate: 4,
    },
  ],
  ENGINEERING: [
    {
      title: 'Ingénieur mécanique',
      description: 'Conception et maintenance de systèmes mécaniques',
      skills: ['Mécanique', 'CAO/DAO', 'Résistance des matériaux'],
      demand: 'High',
      unemployment_rate: 3,
    },
    {
      title: 'Ingénieur civil',
      description:
        "Conception et réalisation d'infrastructures (ponts, routes, bâtiments)",
      skills: ['Génie civil', 'BTP', 'Calcul de structures'],
      demand: 'High',
      unemployment_rate: 3,
    },
    {
      title: 'Ingénieur électrique',
      description: 'Conception de systèmes électriques et électroniques',
      skills: ['Électrotechnique', 'Automatisme', 'Schémas électriques'],
      demand: 'High',
      unemployment_rate: 4,
    },
    {
      title: 'Ingénieur industriel',
      description: 'Optimisation des processus de production en industrie',
      skills: ['Gestion de production', 'Lean manufacturing', 'Supply chain'],
      demand: 'High',
      unemployment_rate: 4,
    },
    {
      title: 'Ingénieur en maintenance',
      description: 'Gestion et optimisation de la maintenance industrielle',
      skills: ['Maintenance', 'GMAO', 'Fiabilité'],
      demand: 'Medium',
      unemployment_rate: 5,
    },
  ],
};

@Injectable()
export class ChatbotService {
  private readonly logger = new Logger(ChatbotService.name);
  private sessionStudentData: Partial<StudentData> = {};
  private conversationMemory: ConversationMemory;
  private fullFieldsData: FullFieldData[] = [];

  constructor(
    private readonly ollamaConfig: OllamaConfigService,
    private readonly aiService: AiService,
    private readonly intentDetector: IntentDetectorService,
    private readonly safetyRules: SafetyRulesService,
    private readonly responseBuilder: ResponseBuilderService,
    private readonly ragService: RagService,
    private readonly memoryService: MemoryService,
    private readonly followupGenerator: FollowupGenerator,
    private readonly dynamicRoadmap: DynamicRoadmapService,
    private readonly domainMatcher: DomainMatcherService,
    private readonly orientationDataset: OrientationDatasetService,
  ) {
    this.conversationMemory = this.memoryService.initializeMemory();
    this.loadFullFieldsData();
  }

  private loadFullFieldsData(): void {
    for (const p of [
      path.join(process.cwd(), 'lib', 'data', 'fields.json'),
      path.join(__dirname, '..', '..', '..', 'lib', 'data', 'fields.json'),
    ]) {
      try {
        if (fs.existsSync(p)) {
          const parsed = JSON.parse(fs.readFileSync(p, 'utf-8'));
          this.fullFieldsData = parsed.fields || [];
          this.logger.log(`Loaded ${this.fullFieldsData.length} fields`);
          return;
        }
      } catch (e) {
        this.logger.warn(`[chatbot] failed to load fields file ${p}: ${e}`);
      }
    }
  }

  private getFieldByInterest(interest: string): FullFieldData | undefined {
    const map: Record<string, string> = {
      tech: 'IT',
      sport: 'Sport',
      health: 'Medical / Health',
      business: 'Business / Management',
      art: 'Arts & Design',
    };
    const name = map[interest];
    return name ? this.fullFieldsData.find((f) => f.field === name) : undefined;
  }

  // ============================================================
  // 🧠 MAIN ENTRY POINT
  // ============================================================
  async processMessage(
    message: string,
    studentData?: StudentData,
    conversationHistory: ConversationMessage[] = [],
  ): Promise<string> {
    const userMessage = message?.trim();
    if (!userMessage) return 'Message non valide';

    this.mergeSessionStudentData(studentData);
    const parsed = this.extractStudentDataFromMessage(userMessage);
    this.mergeSessionStudentData(parsed);
    this.syncMemoryToSessionData();

    const lang = studentData?.language || detectLanguage(userMessage);

    // ⚠️ DETECT DOMAIN FIRST using priority-ordered detectDomain()
    const rawCleaned = cleanMessage(userMessage);
    const detectedDomain = detectDomain(rawCleaned || userMessage);
    const advisorIntent = this.intentDetector.detectIntent(userMessage);

    // Store domain in memory (only if not rejected)
    if (detectedDomain) {
      const rejected = this.getMemory().rejectedDomains || [];
      if (!rejected.includes(detectedDomain)) {
        const interestValue = domainToInterest(detectedDomain);
        if (
          interestValue &&
          this.sessionStudentData.interest !== interestValue
        ) {
          this.sessionStudentData.interest = interestValue;
        }
        this.sessionStudentData.preferredDomain = detectedDomain;
      }
    }

    // Extract from memory
    const extractedIntent = this.memoryService.extractFromMessage(
      userMessage,
      this.conversationMemory,
    );
    this.conversationMemory = this.memoryService.updateMemory(
      this.conversationMemory,
      extractedIntent,
      userMessage,
    );

    // Rejection
    if (advisorIntent === 'rejection') {
      return this.handleRejection(userMessage, lang);
    }

    // Greeting
    if (advisorIntent === 'greeting') {
      return lang === 'ar'
        ? 'سلام 👋 أنا مساعد التوجيه.\nتقدر تسأل على: برامج دراسة، خدمات، مهارات، مقارنات، رواتب، roadmap'
        : 'Salut 👋 Je suis ton assistant.\nTu peux demander: programmes, métiers, compétences, comparaisons, salaires, roadmap';
    }

    // If no domain detected, ask user
    if (!detectedDomain && !this.sessionStudentData.interest) {
      return lang === 'ar'
        ? '❌ لم أفهم المجال المطلوب.\nحدد المجال اللي تحب: مثلاً "informatique" أو "sport" أو "طب"'
        : '❌ Je n\'ai pas compris le domaine.\nPrécise le domaine: ex: "informatique", "sport", "médecine"';
    }

    // DYNAMIC ROUTING — each intent has its own generator
    switch (advisorIntent) {
      case 'ask_definition':
        return await this.definitionGenerator(userMessage, lang);
      case 'ask_programs':
        const progResult = await this.recommendationGenerator(userMessage, lang, detectedDomain);
        return progResult;
      case 'ask_jobs':
        return await this.jobsGenerator(userMessage, lang, detectedDomain);
      case 'ask_skills':
        return this.skillsGenerator(userMessage, lang, detectedDomain);
      case 'ask_comparison':
        return await this.comparisonGenerator(userMessage, lang, detectedDomain);
      case 'ask_roadmap':
        return this.roadmapGenerator(userMessage, lang, detectedDomain);
      case 'ask_salary':
        return this.salaryGenerator(userMessage, lang, detectedDomain);
      default: {
        const fallbackText =
          lang === 'ar'
            ? 'تقصد برامج دراسة ولا خدمات ولا مهارات؟'
            : 'Tu cherches des programmes, des métiers ou des compétences ?';

        const systemInstruction =
          lang === 'ar'
            ? [
                'أنت مساعد توجيه أكاديمي ومهني.',
                'يمكنك الإجابة على أسئلة المستخدم حول المجالات الدراسية والتقنيات والمفاهيم.',
                'إذا سأل عن مفهوم عام (مثل الذكاء الاصطناعي)، اشرحه بلغة بسيطة.',
                'لا تخترع معلومات عن برامج أو معدلات قبول.',
              ].join('\n')
            : [
                "Tu es un assistant d'orientation academique et professionnel.",
                'Tu peux repondre aux questions sur les domaines, les technologies et les concepts.',
                "Si l'utilisateur demande un concept general (ex: intelligence artificielle), explique-le simplement.",
                "N'invente pas de donnees sur les programmes ou les scores d'admission.",
              ].join('\n');

        try {
          const ctx: string[] = [];
          if (this.sessionStudentData.interest)
            ctx.push(`Interest: ${this.sessionStudentData.interest}`);
          if (this.sessionStudentData.preferredDomain)
            ctx.push(`Domain: ${this.sessionStudentData.preferredDomain}`);
          if (this.sessionStudentData.bacType)
            ctx.push(`Bac: ${this.sessionStudentData.bacType}`);
          if (this.sessionStudentData.score)
            ctx.push(`Score: ${this.sessionStudentData.score}`);

          const result = await this.aiService.generate({
            message: userMessage,
            language: lang,
            context: ctx.length > 0 ? ctx.join('\n') : undefined,
            history: conversationHistory
              .slice(-6)
              .map((m) => ({ role: m.role, content: m.content })),
            systemInstruction,
            questionType: 'general',
            fallback: fallbackText,
          });

          if (result?.text && !result.usedFallback) {
            return result.text;
          }
        } catch (e) {
          this.logger.warn(
            `AI default fallback: ${e instanceof Error ? e.message : String(e)}`,
          );
        }

        return fallbackText;
      }
    }
  }

  // ============================================================
  // 🚨 REJECTION HANDLER
  // ============================================================

  private handleRejection(message: string, lang: 'fr' | 'ar'): string {
    const normalized = message.toLowerCase().trim();
    const rejectedDomains: string[] = [];
    const map: Record<string, string> = {
      réseaux: 'tech',
      reseau: 'tech',
      network: 'tech',
      cyber: 'tech',
      informatique: 'tech',
      dev: 'tech',
      sport: 'sport',
      kine: 'sport',
      kiné: 'sport',
      médecine: 'health',
      medecine: 'health',
      santé: 'health',
      sante: 'health',
      business: 'business',
      commerce: 'business',
      art: 'art',
      design: 'art',
      برمجة: 'tech',
      رياضة: 'sport',
      طب: 'health',
    };
    for (const [term, domain] of Object.entries(map)) {
      if (normalized.includes(term) && !rejectedDomains.includes(domain)) {
        rejectedDomains.push(domain);
      }
    }
    if (rejectedDomains.length > 0) {
      const existing = new Set(this.sessionStudentData.rejectedDomains || []);
      rejectedDomains.forEach((d) => existing.add(d));
      this.sessionStudentData.rejectedDomains = Array.from(existing);
      rejectedDomains.forEach((d) => {
        if (this.sessionStudentData.interest === d) {
          this.sessionStudentData.interest = undefined;
          this.sessionStudentData.preferredDomain = undefined;
        }
      });
      return lang === 'ar'
        ? `تمام، نحّينا ${rejectedDomains.join('، ')} من الاختيارات 👍`
        : `D'accord, j'ai retiré ${rejectedDomains.join(', ')} des options 👍`;
    }
    return lang === 'ar' ? 'تمام 👍' : "D'accord 👍";
  }

  // ============================================================
  // PART 6 — FIX HEALTH PROGRAM FILTERING
  // Ensures HEALTH queries NEVER return IT programs
  // ============================================================
  private enforceDomainPrograms(
    programs: RankedProgram[],
    domain: string | null | undefined,
  ): RankedProgram[] {
    if (!domain) return programs;
    if (programs.length === 0) return programs;

    const domainKey = domain.toUpperCase();

    const aliasField =
      detectField(domain) ||
      (domainKey === 'ENGINEERING'
        ? 'engineering'
        : domainKey === 'IT' || domainKey === 'TECH'
          ? 'it'
          : domainKey === 'HEALTH'
            ? 'health'
            : domainKey === 'SPORT'
              ? 'sport'
              : domainKey === 'ART' || domainKey === 'DESIGN'
                ? 'art'
                : domainKey === 'BUSINESS'
                  ? 'business'
                  : domainKey === 'LANGUAGES' || domainKey === 'LETTERS'
                    ? 'letters'
                    : null);

    if (aliasField) {
      const aliases = FIELD_ALIASES[aliasField];
      const filtered = programs.filter((program) => {
        const searchableText = normalizeText(`
          ${program.program || ''}
          ${program.name || ''}
          ${program.institution || ''}
          ${program.formula || ''}
          ${getFormulaSearchTerms(program.formula)}
          ${program.domain || ''}
        `);

        const matchesAlias =
          aliases.some((alias) =>
            searchableText.includes(normalizeText(alias)),
          ) || normalizeText(program.domain || '') === normalizeText(aliasField);
        return matchesAlias;
      });

      if (filtered.length > 0) return filtered;
    }

    // HEALTH domain: ONLY health/biomedical programs
    if (domainKey === 'HEALTH') {
      const healthFiltered = programs.filter((p) => {
        const haystack = [p.name, p.program, p.formula, p.domain]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .normalize('NFKD')
          .replace(/[\u0300-\u036f]/g, '');
        const healthMatch =
          /\b(biologie|sante|medical|medecine|pharmacie|dentaire|infirmier|soins|paramedical|veterinaire|anesthesie|radiologie|chirurgie|laboratoire|kin[eé]|clinique|hopital|patient|diagnostic|traitement)/i.test(
            haystack,
          );
        const itMatch =
          /\b(informatique|developpement|programmation|reseau|logiciel|software|cyber|data|ia|ai|intelligence artificielle|web|mobile|dev|code)/i.test(
            haystack,
          );
        const result = healthMatch && !itMatch;
        return result;
      });
      if (healthFiltered.length > 0) return healthFiltered;
    }

    // LANGUAGES domain: match letters aliases + formula hints (Arabic titles are not Latin word-boundary friendly)
    if (domainKey === 'LANGUAGES' || domainKey === 'LETTERS') {
      const aliases = FIELD_ALIASES.letters;
      return programs.filter((p) => {
        const searchableText = normalizeText(`
          ${p.program || ''}
          ${p.name || ''}
          ${p.institution || ''}
          ${p.formula || ''}
          ${getFormulaSearchTerms(p.formula)}
          ${p.domain || ''}
        `);
        const langMatch =
          aliases.some((alias) =>
            searchableText.includes(normalizeText(alias)),
          ) || normalizeText(p.domain || '') === normalizeText('letters');
        const artMatch =
          /\b(design|architecture|graphisme|mode|cinema|musique|theatre)\b/i.test(
            searchableText,
          );
        return langMatch && !artMatch;
      });
    }

    // ART domain: ONLY art/design programs
    if (domainKey === 'ART') {
      return programs.filter((p) => {
        const haystack = [p.name, p.program, p.formula, p.domain]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .normalize('NFKD')
          .replace(/[\u0300-\u036f]/g, '');
        return /\b(art|design|architecture|graphisme|graphique|mode|cinema|audiovisuel|musique|theatre|beaux-arts|decoration|creation)\b/i.test(
          haystack,
        );
      });
    }

    // ENGINEERING domain: ONLY engineering programs
    if (domainKey === 'ENGINEERING') {
      return programs.filter((p) => {
        const haystack = [p.name, p.program, p.formula, p.domain]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .normalize('NFKD')
          .replace(/[\u0300-\u036f]/g, '');
        const engMatch =
          /\b(genie|génie|ingenieur|ingénieur|mecanique|mécanique|electrique|électrique|civil|industriel|production|maintenance|electromecanique|robotique|automatique|energie)\b/i.test(
            haystack,
          );
        const sportMatch =
          /\b(sport|coaching|fitness|eps|football|basket|tennis|entrainement)\b/i.test(
            haystack,
          );
        return engMatch && !sportMatch;
      });
    }

    // IT/INFO domain: ONLY IT/info programs
    if (domainKey === 'IT' || domainKey === 'TECH' || domainKey === 'INFO') {
      return programs.filter((p) => {
        const haystack = [p.name, p.program, p.formula, p.domain]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .normalize('NFKD')
          .replace(/[\u0300-\u036f]/g, '');
        const itMatch =
          /\b(informatique|developpement|programmation|reseau|logiciel|software|cyber|data|ia|ai|intelligence artificielle|web|mobile|dev|code|tech|it|genie logiciel|systeme|base de donnees|cloud)\b/i.test(
            haystack,
          );
        const nonItMatch =
          /\b(genie civil|genie mecanique|genie electrique|genie industriel|ingenieur civil|ingenieur mecanique|ingenieur electrique|medecine|pharmacie|infirmier|biologie|sport|coaching|fitness|droit|avocat|architecture|lettres|traduction|journalisme)\b/i.test(
            haystack,
          );
        return itMatch && !nonItMatch;
      });
    }

    return programs;
  }

  /**
   * Stale session interest (e.g. IT from an earlier question) + Bac Lettres
   * yields zero IT programs and a confusing Arabic "no tech programs" message.
   * Ignore tech unless the user explicitly asks for tech in this message.
   */
  private adjustDomainForBac(
    message: string,
    detectedDomain: string | null,
  ): string | null {
    const base =
      detectedDomain || this.sessionStudentData.preferredDomain || null;
    const sessionInterest = this.sessionStudentData.interest;

    const domainForMap =
      base === 'IT' || base === 'tech'
        ? 'IT'
        : sessionInterest === 'tech' && !base
          ? 'IT'
          : base;
    const mapped = domainForMap ? domainToInterest(domainForMap) : undefined;
    const isTech =
      sessionInterest === 'tech' ||
      base === 'IT' ||
      base === 'tech' ||
      (typeof base === 'string' && base.toUpperCase() === 'TECH') ||
      mapped === 'tech';

    if (
      isTech &&
      this.isHumanitiesBac(this.sessionStudentData.bacType) &&
      !this.messageExplicitlyWantsTech(message)
    ) {
      return 'LANGUAGES';
    }
    return base;
  }

  private isHumanitiesBac(bacType?: string): boolean {
    if (!bacType?.trim()) return false;
    const b = normalizeText(bacType);
    return (
      /\b(lettres?|litt[ée]raire|letters?|literature|humanities)\b/i.test(b) ||
      /(lettres|آداب|أداب|اداب|الآداب|الاداب|adab|lettre)/i.test(bacType)
    );
  }

  private messageExplicitlyWantsTech(message: string): boolean {
    return this.detectDynamicIntent(message) === 'tech';
  }

  // ============================================================
  // 📚 DEFINITION GENERATOR — Explain concepts and technologies
  // ============================================================
  private async definitionGenerator(
    message: string,
    lang: 'fr' | 'ar',
  ): Promise<string> {
    const systemInstruction =
      lang === 'ar'
        ? [
            'أنت مساعد تعليمي متخصص في شرح المفاهيم والتقنيات.',
            'عندما يسأل المستخدم "شنية X" أو "ما هو X"، اشرحها بشكل واضح وبسيط.',
            'استخدم أمثلة عملية عندما تكون ذات صلة.',
            'ركز على: التعريف، الاستخدامات الرئيسية، والمهارات المطلوبة لدراستها.',
            'كن موجزاً (200-300 كلمة) لكن معلوماتياً.',
            'لا تقدم معلومات عن برامج أو جامعات محددة في الرد على سؤال تعريف.',
          ].join('\n')
        : [
            'Tu es un assistant educatif specialise dans l\'explication de concepts et technologies.',
            'Quand l\'utilisateur demande "What is X" ou "Explain X", explique-le clairement et simplement.',
            'Utilise des exemples pratiques quand ils sont pertinents.',
            'Focus sur: definition, usages principaux, et competences requises pour l\'etudier.',
            'Sois bref (200-300 mots) mais informatif.',
            'Ne propose pas de programmes ou universites specifiques pour repondre a une question de definition.',
          ].join('\n');

    try {
      const ctx: string[] = [];
      if (this.sessionStudentData.bacType)
        ctx.push(`Bac: ${this.sessionStudentData.bacType}`);
      if (this.sessionStudentData.score)
        ctx.push(`Score: ${this.sessionStudentData.score}`);

      const result = await this.aiService.generate({
        message,
        language: lang,
        context: ctx.length > 0 ? ctx.join('\n') : undefined,
        history: [], // No history for definition questions
        systemInstruction,
        questionType: 'definition',
      });

      if (result?.text) {
        return result.text;
      }
    } catch (e) {
      this.logger.warn(
        `Definition generator error: ${e instanceof Error ? e.message : String(e)}`,
      );
    }

    // Fallback
    return lang === 'ar'
      ? 'عذراً، لم أتمكن من شرح المفهوم. حاول صياغة السؤال بطريقة أخرى.'
      : 'Désolé, je ne peux pas expliquer ce concept maintenant. Essaie une autre formulation.';
  }

  // ============================================================
  // 🏫 RECOMMENDATION GENERATOR — programs ONLY (domain-filtered)
  // ============================================================
  private async recommendationGenerator(
    message: string,
    lang: 'fr' | 'ar',
    detectedDomain: string | null,
  ): Promise<string> {
    const interest = this.resolveInterestIgnoringStaleTech(message);
    const rejected = this.getMemory().rejectedDomains || [];
    const bacType = this.sessionStudentData.bacType;
    const score = this.sessionStudentData.score;
    const domainAdjusted = this.adjustDomainForBac(message, detectedDomain);
    const filterDomain =
      domainAdjusted ??
      detectedDomain ??
      this.sessionStudentData.preferredDomain;

    // Build student profile for profile-based filtering
    const studentProfile = {
      bacType,
      score,
      interest,
      language: lang,
    };

    // NOTE: No strict BAC blocking for general orientation (ask_programs).
    // Users should see available programs even if domain isn't a perfect BAC match.
    // BAC filtering is applied strictly only for roadmap requests.

    // For LANGUAGES/LETTRES domain, DO NOT map to 'art' interest
    let effectiveInterest = interest;
    if (domainAdjusted === 'LANGUAGES' || detectedDomain === 'LANGUAGES') {
      effectiveInterest = undefined; // Don't use interest to avoid art mapping
    }

    const recs = await this.ragService.getRecommendations({
      message,
      bacType,
      score,
      interest: effectiveInterest || undefined,
      limit: 3,
    });

    // Filter out rejected and non-matching domains
    let programs = (recs.programs || []).filter((p) => {
      if (p.domain && rejected.includes(p.domain)) return false;
      const pInterest = effectiveInterest;
      if (pInterest && p.domain && p.domain !== pInterest) return false;
      return true;
    });

    // PART 6 — Enforce HEALTH domain filter (strip IT programs)
    programs = this.enforceDomainPrograms(programs, filterDomain);

    // 🚫 Filter out impossible programs: diff > 25 → DO NOT DISPLAY
    if (score) {
      const beforeScoreFilter = programs.length;
      programs = programs.filter((p) => {
        const lastScore = p.matchingBac?.lastScore;
        if (typeof lastScore !== 'number') return true;
        const diff = lastScore - score;
        return diff <= 25;
      });
    }

    const field = recs.field;
    const blocks: string[] = [];

    // If no programs match, return clear message
    if (programs.length === 0) {
      const domainName = domainLabel(filterDomain || null, lang);
      if (!domainName) {
        return lang === 'ar'
          ? '❌ لا توجد بيانات كافية لهذا المجال حالياً.'
          : '❌ Pas assez de données pour ce domaine actuellement.';
      }
      return lang === 'ar'
        ? `❌ لا توجد برامج متاحة لمجال ${domainName} حالياً.`
        : `❌ Aucun programme disponible pour ${domainName} actuellement.`;
    }

    // 👤 Student info summary
    if (bacType || score) {
      const infoParts: string[] = [];
      if (bacType)
        infoParts.push(lang === 'ar' ? `باك ${bacType}` : `Bac ${bacType}`);
      if (score)
        infoParts.push(lang === 'ar' ? `معدل ${score}` : `score ${score}`);
      blocks.push(`👤 ${infoParts.join(' - ')}`);
    }

    // 🏫 Programs — deterministic response (fallback when AI unavailable)
    const domainDisplay = domainLabel(detectedDomain || interest || '', lang);
    let progSection = '';
    if (programs.length > 0) {
      const lines = programs.slice(0, 4).map((p, i) => {
        const lastScore = p.matchingBac?.lastScore;
        const name = cleanName(p.name || p.program);
        const inst = cleanName(p.institution) || (lang === 'ar' ? 'مؤسسة تعليمية' : 'Établissement');
        const nums = ['❶', '❷', '❸', '❹'];
        const num = nums[i] || `${i + 1}.`;
        let fit = '';
        if (score && lastScore) {
          const diff = lastScore - score;
          if (diff <= 5) {
            fit = lang === 'ar'
              ? `✅ مناسب جداً — معدل القبول (${lastScore}) قريب من معدلك`
              : `✅ Très bien positionné — dernier score ${lastScore}, écart minime`;
          } else if (diff <= 15) {
            fit = lang === 'ar'
              ? `⚡ ممكن بمجهود — معدل القبول ${lastScore} (الفرق ${diff} نقاط)`
              : `⚡ Accessible avec un bon dossier — dernier score ${lastScore} (écart ${diff} pts)`;
          } else {
            fit = lang === 'ar'
              ? `🚀 يحتاج ملفاً قوياً — معدل القبول ${lastScore} (الفرق ${diff} نقاط)`
              : `🚀 Compétitif — dernier score ${lastScore} (écart ${diff} pts)`;
          }
        }
        return `${num} **${name}**\n   🏛 ${inst}\n   ${fit}`;
      });
      progSection = lines.join('\n\n');
    }

    if (lang === 'ar') {
      blocks.push(`🎓 **توصياتي في مجال ${domainDisplay}**${score ? ` (معدل ${score})` : ''}`);
      if (progSection) blocks.push(progSection);
    } else {
      blocks.push(`🎓 **Mes recommandations en ${domainDisplay}**${score ? ` (score ${score})` : ''}`);
      if (progSection) blocks.push(progSection);
    }

    // Personal recommendation footer
    if (programs.length > 0) {
      const best = programs[0];
      const bestName = cleanName(best.name || best.program);
      if (lang === 'ar') {
        blocks.push(
          `💡 **نصيحتي الشخصية:** أنصحك بالتركيز على **${bestName}** — فهو الأنسب لمعدلك وميولك.`,
        );
      } else {
        blocks.push(
          `💡 **Mon conseil personnel:** Je te recommande de viser **${bestName}** — c'est le meilleur choix pour ton profil.`,
        );
      }
    }

    // Follow-up (domain-aware)
    const followUp = this.buildDomainFollowUp(detectedDomain || interest, lang);
    const deterministicResponse = blocks.join('\n\n') + '\n\n' + followUp;

    try {
      const systemInstruction =
        lang === 'ar'
          ? [
              'أنت مرشد توجيه أكاديمي ومهني محترف.',
              'مهمتك: تقديم توصيات برامج دراسية مناسبة للطالب.',
              'القواعد:',
              '- اشرح لماذا كل برنامج مناسب للطالب (معدله، مجاله، اهتماماته).',
              '- لا تستخدم الحقول التقنية الخام مثل "Score:" أو "Difficulty:" أو "Compatibility:" في ردك.',
              '- استخدم لغة طبيعية ودافئة.',
              '- اختم بتوصية شخصية.',
              '- لا تخترع أي برنامج أو معدل غير موجود في المعطيات.',
            ].join('\n')
          : [
              'Tu es un conseiller d\'orientation académique et professionnel.',
              'Ta mission: recommander des programmes d\'études adaptés au profil de l\'étudiant.',
              'Règles:',
              '- Explique POURQUOI chaque programme correspond à l\'étudiant (score, domaine, intérêts).',
              '- N\'affiche jamais les champs techniques bruts comme "Score:", "Difficulty:", "Compatibility:" dans ta réponse.',
              '- Utilise un langage naturel, clair et chaleureux.',
              '- Termine par une recommandation personnalisée.',
              '- N\'invente aucun programme ou score qui ne figure pas dans les données fournies.',
            ].join('\n');

      const ctxLines: string[] = [];
      const domainLabelStr = domainLabel(detectedDomain || interest || '', lang);
      if (lang === 'ar') {
        ctxLines.push(`ملف الطالب:`);
        if (bacType) ctxLines.push(`- الباكالوريا: ${bacType}`);
        if (score) ctxLines.push(`- المعدل: ${score}`);
        ctxLines.push(`- المجال: ${domainLabelStr}`);
        ctxLines.push(``);
        ctxLines.push(`البرامج المقترحة (حسب المجال والملاءمة):`);
        programs.slice(0, 4).forEach((p) => {
          const lastScore = p.matchingBac?.lastScore;
          const name = cleanName(p.name || p.program);
          const inst = cleanName(p.institution);
          let note = '';
          if (score && lastScore) {
            const diff = lastScore - score;
            if (diff <= 5) note = ` — مناسب جدا، معدل القبول ${lastScore}`;
            else if (diff <= 15) note = ` — ممكن بمجهود، معدل القبول ${lastScore}`;
            else note = ` — يحتاج ملفا قويا، معدل القبول ${lastScore}`;
          }
          ctxLines.push(`- ${name} @ ${inst}${note}`);
        });
        if (field) {
          ctxLines.push(``);
          ctxLines.push(`آفاق المجال:`);
          ctxLines.push(`- المستقبل: ${field.future_outlook}`);
          ctxLines.push(`- الطلب: ${field.demand_in_tunisia}`);
          ctxLines.push(`- مخاطر البطالة: ${field.unemployment_risk}`);
        }
      } else {
        ctxLines.push(`Profil étudiant:`);
        if (bacType) ctxLines.push(`- Baccalaureat: ${bacType}`);
        if (score) ctxLines.push(`- Score academique: ${score}`);
        ctxLines.push(`- Domaine d'interet: ${domainLabelStr}`);
        ctxLines.push(``);
        ctxLines.push(`Programmes recommandes (selon le domaine et la compatibilite):`);
        programs.slice(0, 4).forEach((p) => {
          const lastScore = p.matchingBac?.lastScore;
          const name = cleanName(p.name || p.program);
          const inst = cleanName(p.institution);
          let note = '';
          if (score && lastScore) {
            const diff = lastScore - score;
            if (diff <= 5) note = ` — tres bien positionne, dernier score ${lastScore}`;
            else if (diff <= 15) note = ` — accessible avec un bon dossier, dernier score ${lastScore}`;
            else note = ` — competitif, necessite un dossier solide, dernier score ${lastScore}`;
          }
          ctxLines.push(`- ${name} @ ${inst}${note}`);
        });
        if (field) {
          ctxLines.push(``);
          ctxLines.push(`Perspectives du domaine:`);
          ctxLines.push(`- Avenir: ${field.future_outlook}`);
          ctxLines.push(`- Demande: ${field.demand_in_tunisia}`);
          ctxLines.push(`- Risque de chomage: ${field.unemployment_risk}`);
        }
      }

      const result = await this.aiService.generate({
        message,
        language: lang,
        context: ctxLines.join('\n'),
        systemInstruction,
        questionType: 'programs',
        fallback: deterministicResponse,
      });

      if (result?.text && !result.usedFallback) {
        return result.text;
      }
    } catch (e) {
      this.logger.warn(
        `AI recommendation fallback: ${e instanceof Error ? e.message : String(e)}`,
      );
    }

    return deterministicResponse;
  }

  /** Get the effective domain (from whichever source) */
  private getEffectiveDomain(
    message: string,
    detectedDomain?: string | null,
  ): string | null {
    if (detectedDomain) {
      const interest = domainToInterest(detectedDomain);
      return interest || detectedDomain;
    }
    return this.sessionStudentData.interest || null;
  }

  // ============================================================
  // 💼 JOBS GENERATOR — PART 5: FIX CAREERS
  // LETTRES/LANGUAGES returns: traducteur, enseignant, journaliste,
  // rédacteur, communication — NEVER designer, UX/UI, architecte
  // ENGINEERING returns: ingénieur mécanique, civil, électrique, etc.
  // ============================================================
  private async jobsGenerator(
    message: string,
    lang: 'fr' | 'ar',
    effectiveDomain?: string | null,
  ): Promise<string> {
    const adjusted = this.adjustDomainForBac(message, effectiveDomain ?? null);
    const domainKey = this.resolveJobsDomain(message, adjusted);

    // Build student profile for profile-based filtering
    const interestForProfile = this.resolveInterestIgnoringStaleTech(message);
    const studentProfile = {
      bacType: this.sessionStudentData.bacType,
      score: this.sessionStudentData.score,
      interest: interestForProfile,
      language: lang,
    };

    // NOTE: Soft compatibility for career/jobs (ask_jobs).
    // Show a warning but do NOT block — users should explore career options freely.
    // Strict BAC filtering is applied only for roadmap requests.
    const domainField = this.getEffectiveDomain(message, effectiveDomain);
    if (studentProfile.bacType && domainField) {
      const isAllowed = this.ragService['profileFilter'].isDomainAllowed(
        domainField,
        studentProfile.bacType,
      );
      if (!isAllowed) {
        this.logger.warn(
          `Domain ${domainField} not allowed for BAC ${studentProfile.bacType} (soft warning)`,
        );
      }
    }

    // LANGUAGES / LETTRES: Use hardcoded jobs to avoid art fallback
    if (domainKey === 'LANGUAGES' || domainKey === 'LETTERS') {
      return this.formatDomainJobs('LANGUAGES', lang);
    }

    // HEALTH: Use hardcoded medical jobs
    if (domainKey === 'HEALTH') {
      return this.formatDomainJobs('HEALTH', lang);
    }

    // ENGINEERING: Use hardcoded engineering jobs
    if (domainKey === 'ENGINEERING') {
      return this.formatDomainJobs('ENGINEERING', lang);
    }

    const interest = interestForProfile;
    const updatedProfile = {
      ...studentProfile,
      interest: interest || undefined,
    };

    // Use profile-based filtering for jobs
    const jobs = this.ragService.getJobsByFieldAndProfile(
      domainKey,
      updatedProfile,
    );

    // Fallback via recommendations (also filtered by profile)
    const recsResult = jobs.length > 0 ? null : await this.ragService.getRecommendations({
      message,
      bacType: this.sessionStudentData.bacType,
      score: this.sessionStudentData.score,
      interest: interest || undefined,
      limit: 5,
    });
    const fallbackJobs: JobData[] = recsResult?.jobs || jobs;

    if (fallbackJobs.length === 0) {
      return lang === 'ar'
        ? '❌ لا توجد خدمات مطابقة لهذا المجال حالياً.'
        : '❌ Aucun métier trouvé pour ce domaine actuellement.';
    }

    const blocks: string[] = [];
    const jobsToShow = fallbackJobs.slice(0, 3);

    if (jobsToShow.length > 0) {
      const jobBlocks = jobsToShow.map((j) => {
        const salary = j.salary_level
          ? lang === 'ar'
            ? `💰 **الراتب:** ${this.salaryLabel(j.salary_level, lang)}`
            : `💰 **Salaire:** ${this.salaryLabel(j.salary_level, lang)}`
          : '';
        if (lang === 'ar') {
          return `🛡️ **${j.title}**\n📌 ${j.description || ''}\n📈 **الطلب:** ${j.demand || 'Medium'}\n⚠️ **البطالة:** ${j.unemployment_rate !== undefined ? `${j.unemployment_rate}%` : '?'}\n🛠 **المهارات:** ${j.skills?.slice(0, 5).join(', ') || ''}\n${salary}`;
        }
        return `🛡️ **${j.title}**\n📌 ${j.description || ''}\n📈 **Demande:** ${j.demand || 'Medium'}\n⚠️ **Chômage:** ${j.unemployment_rate !== undefined ? `${j.unemployment_rate}%` : '?'}\n🛠 **Compétences:** ${j.skills?.slice(0, 5).join(', ') || ''}\n${salary}`;
      });
      blocks.push(jobBlocks.join('\n\n---\n\n'));
    }

    return blocks.join('\n\n');
  }

  /**
   * Resolve the domain for jobs queries.
   * Special case: "carrière en technologie" → ENGINEERING
   */
  private resolveJobsDomain(
    message: string,
    effectiveDomain?: string | null,
  ): string {
    // PART 4: explicit "carrière… technologie" → engineering (before session defaults)
    const careerTerms =
      /carrière|carriere|débouchés|debouches|métiers|metiers|opportunités|opportunites|travail/i;
    const techTerms = /technologie|technology/i;
    if (careerTerms.test(message) && techTerms.test(message)) {
      return 'ENGINEERING';
    }

    if (effectiveDomain === 'LANGUAGES') {
      return 'LANGUAGES';
    }

    let domainKey = (
      effectiveDomain ||
      this.sessionStudentData.preferredDomain ||
      ''
    ).toUpperCase();
    if (domainKey === 'TECH') {
      domainKey = 'IT';
    }

    return domainKey;
  }

  /** Format hardcoded domain jobs (for LANGUAGES, HEALTH, ENGINEERING, etc.) */
  private formatDomainJobs(domainKey: string, lang: 'fr' | 'ar'): string {
    const jobs = DOMAIN_JOBS[domainKey];
    if (!jobs || jobs.length === 0) {
      return lang === 'ar'
        ? '❌ لا توجد خدمات مطابقة لهذا المجال حالياً.'
        : '❌ Aucun métier trouvé pour ce domaine actuellement.';
    }

    const blocks: string[] = [];
    const domainName = domainLabel(domainKey, lang);
    if (lang === 'ar') {
      blocks.push(`💼 **خدمات ${domainName}**\n`);
    } else {
      blocks.push(`💼 **Métiers ${domainName}**\n`);
    }

    const jobBlocks = jobs.slice(0, 4).map((j) => {
      if (lang === 'ar') {
        return `🛡️ **${j.title}**\n📌 ${j.description || ''}\n📈 **الطلب:** ${j.demand || 'Medium'}\n⚠️ **البطالة:** ${j.unemployment_rate !== undefined ? `${j.unemployment_rate}%` : '?'}\n🛠 **المهارات:** ${j.skills?.slice(0, 5).join(', ') || ''}`;
      }
      return `🛡️ **${j.title}**\n📌 ${j.description || ''}\n📈 **Demande:** ${j.demand || 'Medium'}\n⚠️ **Chômage:** ${j.unemployment_rate !== undefined ? `${j.unemployment_rate}%` : '?'}\n🛠 **Compétences:** ${j.skills?.slice(0, 5).join(', ') || ''}`;
    });
    blocks.push(jobBlocks.join('\n\n---\n\n'));

    return blocks.join('\n');
  }

  // ============================================================
  // 🛠 SKILLS GENERATOR
  // ============================================================
  private readonly frontendSkills = {
    tech: [
      'HTML',
      'CSS',
      'JavaScript',
      'TypeScript',
      'React',
      'Tailwind CSS',
      'Git/GitHub',
    ],
    tools: ['VSCode', 'Figma basics', 'Chrome DevTools'],
    projects: ['Landing page', 'Dashboard', 'Portfolio'],
    nextStep: 'freelance or internship',
  };

  private readonly backendSkills = {
    tech: ['Node.js', 'Python', 'SQL', 'APIs', 'Databases', 'Docker'],
    tools: ['Postman', 'VSCode', 'Terminal'],
    projects: ['REST API', 'CRUD app', 'Auth system'],
    nextStep: 'backend internship',
  };

  private detectSkillsSubDomain(message: string): string | null {
    const m = message.toLowerCase();
    if (/(frontend|front-end|front|react|ui|ux|html|css)/i.test(m))
      return 'frontend';
    if (/(backend|back-end|back|node|express|api|sql)/i.test(m))
      return 'backend';
    if (/(cyber|sécurité|security|hack|pentest)/i.test(m)) return 'cyber';
    if (/(data|machine learning|ai|analyse)/i.test(m)) return 'data';
    if (/(mobile|ios|android|app)/i.test(m)) return 'mobile';
    if (/(réseau|reseau|network|admin sys)/i.test(m)) return 'reseau';
    return null;
  }

  private skillsGenerator(
    message: string,
    lang: 'fr' | 'ar',
    effectiveDomain?: string | null,
  ): string {
    const domain = this.getEffectiveDomain(message, effectiveDomain);

    // Build student profile for profile-based filtering
    const studentProfile = {
      bacType: this.sessionStudentData.bacType,
      score: this.sessionStudentData.score,
      interest: this.sessionStudentData.interest,
      language: lang,
    };

    // NOTE: No strict BAC blocking for skills (ask_skills).
    // Skills recommendations are informational and should not block
    // normal orientation conversations. BAC filtering applied only for roadmaps.

    const subDomain = this.detectSkillsSubDomain(message);
    if (subDomain && domain === 'tech') {
      if (subDomain === 'frontend') {
        return this.formatSkillsResponse(
          'Frontend Developer',
          this.frontendSkills,
          lang,
        );
      }
      if (subDomain === 'backend') {
        return this.formatSkillsResponse(
          'Backend Developer',
          this.backendSkills,
          lang,
        );
      }
    }

    const interest = this.resolveEffectiveInterest(message);
    if (!interest && !domain) {
      return lang === 'ar'
        ? '❌ ما عنديش معلومات كافية. حدد المجال اللي تحب.'
        : "❌ Pas assez d'informations. Précise le domaine.";
    }

    const fullField = this.getFieldByInterest(interest || domain || '');
    if (!fullField) {
      return lang === 'ar'
        ? '❌ معلومات المهارات غير متوفرة لهذا المجال حالياً.'
        : '❌ Compétences non disponibles pour ce domaine.';
    }

    const techSkills =
      fullField.required_skills?.technical_skills?.slice(0, 6) || [];
    const softSkills =
      fullField.required_skills?.soft_skills?.slice(0, 5) || [];
    const tools =
      fullField.required_skills?.tools_and_technologies?.slice(0, 5) || [];
    const fieldName = fullField.field;

    const learningOrder = this.buildLearningOrder(
      interest || domain || '',
      lang,
    );

    const result: string[] = [];
    if (lang === 'ar') {
      result.push(`🛠 **مهارات ${fieldName}**\n`);
      result.push(
        `**🔧 تقنية:**\n${techSkills.map((s) => `• ${s}`).join('\n')}\n`,
      );
      result.push(
        `**🤝 لطيفة:**\n${softSkills.map((s) => `• ${s}`).join('\n')}\n`,
      );
      result.push(
        `**⚙️ تكنولوجيات:**\n${tools.map((s) => `• ${s}`).join('\n')}\n`,
      );
      if (learningOrder) result.push(`**📚 ترتيب التعلم:**\n${learningOrder}`);
    } else {
      result.push(`🛠 **Compétences ${fieldName}**\n`);
      result.push(
        `**🔧 Techniques:**\n${techSkills.map((s) => `• ${s}`).join('\n')}\n`,
      );
      result.push(
        `**🤝 Humaines:**\n${softSkills.map((s) => `• ${s}`).join('\n')}\n`,
      );
      result.push(
        `**⚙️ Technologies:**\n${tools.map((s) => `• ${s}`).join('\n')}\n`,
      );
      if (learningOrder)
        result.push(`**📚 Ordre d\'apprentissage:**\n${learningOrder}`);
    }

    return result.join('\n');
  }

  private formatSkillsResponse(
    title: string,
    skills: {
      tech: string[];
      tools: string[];
      projects: string[];
      nextStep: string;
    },
    lang: 'fr' | 'ar',
  ): string {
    if (lang === 'ar') {
      return (
        `🎨 **${title}**\n\n` +
        `🛠 **لازم تتعلم:**\n${skills.tech.map((s) => `• ${s}`).join('\n')}\n\n` +
        `⚙️ **أدوات:**\n${skills.tools.map((s) => `• ${s}`).join('\n')}\n\n` +
        `📁 **مشاريع:**\n${skills.projects.map((s) => `• ${s}`).join('\n')}\n\n` +
        `🚀 **الخطوة الجاية:**\n${skills.nextStep}`
      );
    }
    return (
      `🎨 **${title}**\n\n` +
      `🛠 **Skills:**\n${skills.tech.map((s) => `• ${s}`).join('\n')}\n\n` +
      `⚙️ **Tools:**\n${skills.tools.map((s) => `• ${s}`).join('\n')}\n\n` +
      `📁 **Projects:**\n${skills.projects.map((s) => `• ${s}`).join('\n')}\n\n` +
      `🚀 **Next step:**\n${skills.nextStep}`
    );
  }

  private buildLearningOrder(
    interestOrDomain: string,
    lang: 'fr' | 'ar',
  ): string {
    const interest = domainToInterest(interestOrDomain) || interestOrDomain;
    const orders: Record<string, string[]> = {
      tech: [
        '1. أساسيات البرمجة',
        '2. تطوير ويب (HTML, CSS, JS)',
        '3. إطار عمل (React, Angular)',
        '4. Backend + قاعدة بيانات',
        '5. مشاريع شخصية',
      ],
      sport: [
        '1. علوم الرياضة',
        '2. تشريح وفسيولوجيا',
        '3. تدريب عملي',
        '4. شهادة تخصص',
        '5. تطبيق مع أندية',
      ],
      health: [
        '1. علوم أساسية (بيولوجيا، كيمياء)',
        '2. دراسة طبية',
        '3. تخصص',
        '4. تربص عملي',
        '5. ممارسة',
      ],
      business: [
        '1. أساسيات الإدارة',
        '2. محاسبة / تمويل',
        '3. تسويق',
        '4. خبرة ميدانية',
        '5. تخصص (MBA...)',
      ],
      art: [
        '1. أساسيات التصميم',
        '2. أدوات (Photoshop, Figma)',
        '3. مشاريع',
        '4. معرض أعمال (Portfolio)',
        '5. تخصص',
      ],
      languages: [
        '1. إتقان لغة أجنبية',
        '2. دراسة لغوية معمقة',
        '3. تخصص (ترجمة / صحافة / تدريس)',
        '4. تطبيق عملي',
        '5. شهادة مهنية',
      ],
      engineering: [
        '1. أساسيات الرياضيات والفيزياء',
        '2. تخصص هندسي',
        '3. مشاريع تطبيقية',
        '4. تربص ميداني',
        '5. شهادة مهنية',
      ],
    };
    const order = orders[interest];
    if (!order) return '';
    if (lang !== 'ar') {
      const en: Record<string, string[]> = {
        tech: [
          '1. Programming basics',
          '2. Web dev (HTML, CSS, JS)',
          '3. Framework (React, Angular)',
          '4. Backend + DB',
          '5. Personal projects',
        ],
        sport: [
          '1. Sport science',
          '2. Anatomy/physiology',
          '3. Practical training',
          '4. Certification',
          '5. Apply with clubs',
        ],
        health: [
          '1. Basic sciences',
          '2. Medical study',
          '3. Specialization',
          '4. Internship',
          '5. Practice',
        ],
        business: [
          '1. Management basics',
          '2. Accounting/finance',
          '3. Marketing',
          '4. Field experience',
          '5. Specialization (MBA...)',
        ],
        art: [
          '1. Design basics',
          '2. Tools (Photoshop, Figma)',
          '3. Projects',
          '4. Portfolio',
          '5. Specialization',
        ],
        languages: [
          '1. Master a foreign language',
          '2. Advanced language study',
          '3. Specialize (translation/journalism/teaching)',
          '4. Practical application',
          '5. Professional certification',
        ],
        engineering: [
          '1. Math and physics basics',
          '2. Engineering specialization',
          '3. Applied projects',
          '4. Field internship',
          '5. Professional certification',
        ],
      };
      return (en[interest] || []).join('\n');
    }
    return order.join('\n');
  }

  // ============================================================
  // PART 3 — FIX comparisonGenerator()
  // For EACH entity: search separately, compute independently
  // NEVER reuse first entity values
  // ============================================================
  private async comparisonGenerator(
    message: string,
    lang: 'fr' | 'ar',
    effectiveDomain?: string | null,
  ): Promise<string> {
    const score = this.sessionStudentData.score;
    const bacType = this.sessionStudentData.bacType;

    // Build student profile for profile-based filtering
    const studentProfile = {
      bacType,
      score,
      interest: this.sessionStudentData.interest,
      language: lang,
    };

    // PART 2 — Use clean comparison entities
    const items = this.extractComparisonEntities(message);
    const item1 = items[0] || 'option A';
    const item2 = items[1] || 'option B';

    // INDEPENDENT queries — each entity gets its OWN results
    // No shared interest override — detect each entity's domain separately
    const matchedDomain1 = this.findComparisonDomain(item1);
    const matchedDomain2 = this.findComparisonDomain(item2);
    const e1Domain = detectDomain(item1) || domainToBroadKey(matchedDomain1);
    const e2Domain = detectDomain(item2) || domainToBroadKey(matchedDomain2);

    // NOTE: No BAC blocking for comparisons (ask_comparison).
    // Users should be able to compare any fields freely.
    // Strict BAC filtering is applied only for roadmap requests.

    // Map domain to interest for RAG queries (but bypass session interest)
    const e1Interest = domainToInterest(e1Domain);
    const e2Interest = domainToInterest(e2Domain);

    // Build entity-specific messages that include domain keywords
    // This prevents interest override in RAG by using entity-specific interest
    const [recs1, recs2] = await Promise.all([
      this.ragService.getRecommendations({
        message: item1,
        bacType: this.sessionStudentData.bacType,
        score,
        interest: e1Interest,
        limit: 3,
      }),
      this.ragService.getRecommendations({
        message: item2,
        bacType: this.sessionStudentData.bacType,
        score,
        interest: e2Interest,
        limit: 3,
      }),
    ]);

    // Apply domain enforcement for each entity
    let prog1Entities = recs1.programs || [];
    if (e1Domain) {
      prog1Entities = this.enforceDomainPrograms(prog1Entities, e1Domain);
    }
    let prog2Entities = recs2.programs || [];
    if (e2Domain) {
      prog2Entities = this.enforceDomainPrograms(prog2Entities, e2Domain);
    }

    const field1 =
      recs1.field || this.fieldDataFromDomain(matchedDomain1) || undefined;
    const field2 =
      recs2.field || this.fieldDataFromDomain(matchedDomain2) || undefined;
    // Use BEST matching program from each entity's independent results
    const prog1 = this.findBestMatchingProgram(prog1Entities, e1Domain);
    const prog2 = this.findBestMatchingProgram(prog2Entities, e2Domain);

    const score1 = prog1?.matchingBac?.lastScore;
    const score2 = prog2?.matchingBac?.lastScore;

    const blocks: string[] = [];

    if (lang === 'ar') {
      blocks.push(`⚖️ **مقارنة بين ${item1} و ${item2}**\n`);

      blocks.push(`**1️⃣ ${item1}**`);
      if (score1 !== undefined) blocks.push(`📊 **آخر score:** ${score1}`);
      if (prog1?.name) blocks.push(`🏫 ${prog1.name}@${prog1.institution}`);
      if (field1?.future_outlook)
        blocks.push(`📈 **المستقبل:** ${field1.future_outlook}`);
      if (field1?.demand_in_tunisia)
        blocks.push(`📈 **الطلب:** ${field1.demand_in_tunisia}`);
      if (field1?.unemployment_risk)
        blocks.push(`⚠️ **البطالة:** ${field1.unemployment_risk}`);

      blocks.push(`\n**2️⃣ ${item2}**`);
      if (score2 !== undefined) blocks.push(`📊 **آخر score:** ${score2}`);
      if (prog2?.name) blocks.push(`🏫 ${prog2.name}@${prog2.institution}`);
      if (field2?.future_outlook)
        blocks.push(`📈 **المستقبل:** ${field2.future_outlook}`);
      if (field2?.demand_in_tunisia)
        blocks.push(`📈 **الطلب:** ${field2.demand_in_tunisia}`);
      if (field2?.unemployment_risk)
        blocks.push(`⚠️ **البطالة:** ${field2.unemployment_risk}`);

      // INDEPENDENT comparison logic:
      if (score !== undefined && score1 != null && score2 != null) {
        const gap1 = score - score1;
        const gap2 = score - score2;
        if (gap1 >= 0 && gap2 >= 0) {
          blocks.push(`\n🎯 **الخلاصة:** بمعدل ${score}، التخصصين متاحين لك.`);
        } else if (gap1 >= 0 && gap2 < 0) {
          blocks.push(
            `\n🎯 **الخلاصة:** بمعدل ${score}، ${item1} أضمن من ${item2}.`,
          );
        } else if (gap2 >= 0 && gap1 < 0) {
          blocks.push(
            `\n🎯 **الخلاصة:** بمعدل ${score}، ${item2} أضمن من ${item1}.`,
          );
        } else {
          const closer = gap1 > gap2 ? item1 : item2;
          blocks.push(
            `\n🎯 **الخلاصة:** ${closer} أقرب لمعدلك (فرق ${Math.abs(Math.min(gap1, gap2))} نقطة).`,
          );
        }
      } else {
        blocks.push(
          `\n🎯 **الخلاصة:** ${this.buildQualitativeComparison(item1, item2, field1, field2, 'ar')}`,
        );
      }
    } else {
      blocks.push(`⚖️ **Comparaison: ${item1} vs ${item2}**\n`);

      blocks.push(`**1️⃣ ${item1}**`);
      if (score1 !== undefined) blocks.push(`📊 **Dernier score:** ${score1}`);
      if (prog1?.name) blocks.push(`🏫 ${prog1.name}@${prog1.institution}`);
      if (field1?.future_outlook)
        blocks.push(`📈 **Avenir:** ${field1.future_outlook}`);
      if (field1?.demand_in_tunisia)
        blocks.push(`📈 **Demande:** ${field1.demand_in_tunisia}`);
      if (field1?.unemployment_risk)
        blocks.push(`⚠️ **Chômage:** ${field1.unemployment_risk}`);

      blocks.push(`\n**2️⃣ ${item2}**`);
      if (score2 !== undefined) blocks.push(`📊 **Dernier score:** ${score2}`);
      if (prog2?.name) blocks.push(`🏫 ${prog2.name}@${prog2.institution}`);
      if (field2?.future_outlook)
        blocks.push(`📈 **Avenir:** ${field2.future_outlook}`);
      if (field2?.demand_in_tunisia)
        blocks.push(`📈 **Demande:** ${field2.demand_in_tunisia}`);
      if (field2?.unemployment_risk)
        blocks.push(`⚠️ **Chômage:** ${field2.unemployment_risk}`);

      if (score != null && score1 != null && score2 != null) {
        const gap1 = score - score1;
        const gap2 = score - score2;
        if (gap1 >= 0 && gap2 >= 0) {
          blocks.push(
            `\n🎯 **Conclusion:** Avec ${score}, les deux sont accessibles.`,
          );
        } else if (gap1 >= 0 && gap2 < 0) {
          blocks.push(
            `\n🎯 **Conclusion:** Avec ${score}, ${item1} est plus sûr que ${item2}.`,
          );
        } else if (gap2 >= 0 && gap1 < 0) {
          blocks.push(
            `\n🎯 **Conclusion:** Avec ${score}, ${item2} est plus sûr que ${item1}.`,
          );
        } else {
          const closer = gap1 > gap2 ? item1 : item2;
          blocks.push(
            `\n🎯 **Conclusion:** ${closer} est plus proche de ton score (écart ${Math.abs(Math.min(gap1, gap2))} pts).`,
          );
        }
      } else {
        blocks.push(
          `\n🎯 **Conclusion:** ${this.buildQualitativeComparison(item1, item2, field1, field2, 'fr')}`,
        );
      }
    }

    return blocks.join('\n');
  }

  private findComparisonDomain(item: string): Domain | null {
    return (
      this.domainMatcher.findDomainStrict(item) ||
      this.domainMatcher.findDomainFuzzy(item) ||
      this.domainMatcher.quickMatch(item)
    );
  }

  private fieldDataFromDomain(domain: Domain | null): FieldData | null {
    if (!domain) return null;
    return {
      field: domain.field,
      keywords: [...(domain.aliases || []), ...(domain.keywords || [])],
      demand_in_tunisia: domain.demand_in_tunisia,
      future_outlook: domain.future_outlook,
      unemployment_risk: domain.unemployment_risk,
    };
  }

  private buildQualitativeComparison(
    item1: string,
    item2: string,
    field1: FieldData | undefined,
    field2: FieldData | undefined,
    lang: 'fr' | 'ar',
  ): string {
    const demand1 = (field1?.demand_in_tunisia || '').toLowerCase();
    const demand2 = (field2?.demand_in_tunisia || '').toLowerCase();
    const risk1 = (field1?.unemployment_risk || '').toLowerCase();
    const risk2 = (field2?.unemployment_risk || '').toLowerCase();

    const scoreDemand = (value: string) =>
      value.includes('very high')
        ? 3
        : value.includes('high')
          ? 2
          : value.includes('medium')
            ? 1
            : 0;
    const scoreRisk = (value: string) =>
      value.includes('very low')
        ? 3
        : value.includes('low')
          ? 2
          : value.includes('moderate')
            ? 1
            : 0;

    const total1 = scoreDemand(demand1) + scoreRisk(risk1);
    const total2 = scoreDemand(demand2) + scoreRisk(risk2);

    if (!field1 && !field2) {
      return lang === 'ar'
        ? 'المجالين قريبين؛ اختار حسب ميولك ومشاريعك الأولى.'
        : 'les deux options restent proches; choisis selon tes projets et tes préférences.';
    }
    if (total1 === total2) {
      return lang === 'ar'
        ? `${item1} و ${item2} عندهم آفاق قوية؛ الفرق يكون أكثر في نوع العمل اليومي.`
        : `${item1} et ${item2} ont de bonnes perspectives; la différence se joue surtout sur le travail quotidien.`;
    }

    const better = total1 > total2 ? item1 : item2;
    return lang === 'ar'
      ? `${better} يظهر أقوى قليلاً حسب الطلب والمخاطر، مع بقاء الاختيار مرتبط بميولك.`
      : `${better} ressort légèrement mieux selon la demande et le risque, mais le choix dépend de tes préférences.`;
  }

  // ============================================================
  // HELPER: findBestMatchingProgram()
  // Find the BEST program for domain comparison
  // Priority: 1) Programs with real admission scores, 2) Domain-relevant programs, 3) Any available program
  // ============================================================
  private findBestMatchingProgram(
    programs: any[],
    domain?: string | null,
  ): any | null {
    if (!programs || programs.length === 0) return null;

    // Filter out 'other' domain programs first
    const relevantPrograms = programs.filter((p) => p.domain !== 'other');
    const candidates = relevantPrograms.length > 0 ? relevantPrograms : programs;

    // Priority 1: Programs with real admission scores
    const programsWithScores = candidates.filter(
      (p) => p.matchingBac?.lastScore !== undefined && p.matchingBac?.lastScore !== null,
    );

    if (programsWithScores.length > 0) {
      // Sort by score (highest first) to get the most competitive/relevant program
      return programsWithScores.sort((a, b) => 
        (b.matchingBac?.lastScore || 0) - (a.matchingBac?.lastScore || 0)
      )[0];
    }

    // Priority 2: Domain-relevant programs (check program name and institution)
    if (domain) {
      const domainKeywords = this.getDomainKeywords(domain);
      const domainRelevant = candidates.filter((p) => {
        const searchText = `${p.program || ''} ${p.name || ''} ${p.institution || ''}`.toLowerCase();
        return domainKeywords.some((keyword) => searchText.includes(keyword.toLowerCase()));
      });

      if (domainRelevant.length > 0) {
        return domainRelevant[0];
      }
    }

    // Priority 3: First available program
    return candidates[0];
  }

  // ============================================================
  // HELPER: getDomainKeywords()
  // Get relevant keywords for a domain to help with program matching
  // ============================================================
  private getDomainKeywords(domain: string): string[] {
    const keywordMap: Record<string, string[]> = {
      HEALTH: [
        'médecine', 'medecine', 'santé', 'sante', 'pharmacie', 'infirmier', 
        'dentaire', 'biologie', 'soins', 'طب', 'صحة', 'صيدلة', 'تمريض'
      ],
      IT: [
        'informatique', 'informatia', 'développement', 'programmation', 'software',
        'réseau', 'data', 'cyber', 'web', 'mobile', 'اعلامية', 'معلوماتية', 'برمجة'
      ],
      BUSINESS: [
        'gestion', 'business', 'commerce', 'finance', 'marketing', 'économie',
        'comptabilité', 'management', 'إدارة', 'تجارة', 'اقتصاد'
      ],
      ENGINEERING: [
        'ingénieur', 'génie', 'mécanique', 'électrique', 'civil', 'industriel',
        'هندسة', 'مهندس', 'ميكانيك', 'كهرباء'
      ],
      LAW: [
        'droit', 'avocat', 'justice', 'juridique', 'قانون', 'محامي', 'عدالة'
      ],
      LANGUAGES: [
        'lettres', 'langues', 'traduction', 'français', 'anglais', 'arabe',
        'لغات', 'ترجمة', 'آداب'
      ],
      ART: [
        'art', 'design', 'architecture', 'musique', 'cinéma', 'فن', 'تصميم'
      ],
      SPORT: [
        'sport', 'éducation physique', 'kine', 'coaching', 'رياضة', 'تربية بدنية'
      ]
    };

    return keywordMap[domain] || [];
  }

  // ============================================================
  // PART 2 — extractComparisonEntities()
  // Clean the message FIRST, then split ONLY on separators
  // NEVER keep "(mon score", "?", extra fragments
  // ============================================================
  private extractComparisonEntities(message: string): string[] {
    // Step 1: Clean the message thoroughly
    const cleaned = cleanMessage(message);
    if (!cleaned) return ['option 1', 'option 2'];

    // Step 2: Remove comparison verbs
    let m = cleaned;
    const comparisonVerbs = [
      'قارن',
      'قارن بين',
      'مقارنة',
      'comparer',
      'compare',
      'comparaison',
      'فرق بين',
      'difference',
      'différence',
      'خير بين',
      'أفضل',
      'افضل',
      'الفرق',
    ];
    for (const verb of comparisonVerbs) {
      m = m.replace(verb, '');
    }

    // Step 3: Split ONLY using separators
    const separators = /(?:ou|ou bien|vs|versus|\/|ولا|walou|أو|او|or|\|)/i;
    let parts = m
      .split(separators)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    // Step 4: Remove stop words
    const stopWords = [
      'entre',
      'between',
      'et',
      'and',
      'و',
      'مع',
      'بين',
      'comparer',
      'compare',
      'مقارنة',
      'قارن',
      'الفرق',
      'difference',
      'فرق',
    ];
    parts = parts.filter((p) => !stopWords.includes(p));

    // Step 5: If we still don't have 2 items, try to find known entities
    if (parts.length < 2) {
      const knownItems = [
        'medecine',
        'médecine',
        'pharmacie',
        'infirmier',
        'informatique',
        'web',
        'data',
        'dev',
        'reseaux',
        'réseaux',
        'cyber',
        'sport',
        'kine',
        'kiné',
        'coaching',
        'business',
        'commerce',
        'gestion',
        'finance',
        'marketing',
        'art',
        'design',
        'architecture',
        'droit',
        'avocat',
        'notaire',
        'lettres',
        'traduction',
        'journalisme',
        'genie civil',
        'génie civil',
        'mecanique',
        'mécanique',
        'industriel',
        'electrique',
        'électrique',
        'math',
        'physique',
        'chimie',
        'biologie',
        'frontend',
        'backend',
        'mobile',
      ];
      const found = knownItems.filter((i) => {
        return cleaned.includes(i);
      });
      if (found.length >= 2) return found.slice(0, 2);
      if (found.length === 1) return [found[0], parts[0] || 'option 2'];
    }

    return parts.length >= 2 ? parts.slice(0, 2) : ['option 1', 'option 2'];
  }

  // ============================================================
  // 🗺️ ROADMAP GENERATOR
  // ============================================================
  private roadmapGenerator(
    message: string,
    lang: 'fr' | 'ar',
    effectiveDomain?: string | null,
  ): string {
    // Extract domain name from the message by removing roadmap keywords
    const roadmapKeywords = [
      'roadmap',
      'parcours',
      'chemin',
      'path',
      'carrière',
      'career',
      'مسار',
      'طريق',
    ];
    let domainQuery = message.toLowerCase();

    for (const keyword of roadmapKeywords) {
      domainQuery = domainQuery.replace(
        new RegExp(`\\b${keyword}\\b`, 'gi'),
        '',
      );
    }
    domainQuery = domainQuery.trim();

    // Try multiple strategies to find the domain
    let matchedDomain: any = null;
    let domainField: string | null = null;

    // Strategy 1: Use effectiveDomain if provided and try STRICT matching first
    if (effectiveDomain) {
      matchedDomain = this.domainMatcher.findDomainStrict(effectiveDomain);
      // Fallback to fuzzy only if strict fails
      if (!matchedDomain) {
        matchedDomain = this.domainMatcher.findDomainFuzzy(effectiveDomain);
      }
    }

    // Strategy 2: Try to find domain from the extracted query using STRICT matching
    if (!matchedDomain && domainQuery) {
      matchedDomain = this.domainMatcher.findDomainStrict(domainQuery);
      // Fallback to fuzzy only if strict fails
      if (!matchedDomain) {
        matchedDomain = this.domainMatcher.findDomainFuzzy(domainQuery);
      }
    }

    // Strategy 3: Try session interest with STRICT matching
    if (!matchedDomain && this.sessionStudentData.interest) {
      const interestMatch = this.domainMatcher.findDomainStrict(
        this.sessionStudentData.interest,
      );
      if (interestMatch) {
        matchedDomain = interestMatch;
      }
    }

    // Strategy 4: Use effectiveDomain directly as fallback
    if (!matchedDomain && effectiveDomain) {
      domainField = effectiveDomain;
    }

    // If we found a matched domain, use its field name
    if (matchedDomain) {
      domainField = matchedDomain.field;
    }

    if (!domainField) {
      return lang === 'ar'
        ? '🗺️ **خريطة الطريق:** حدد المجال اللي تحب (مثلاً: "roadmap cyber")'
        : '🗺️ **Roadmap:** Précise le domaine (ex: "roadmap Cybersecurity")';
    }

    // ============================================================
    // 🚫 STRICT BAC filtering — ONLY for roadmap requests
    // The incompatibility message MUST only appear when user
    // explicitly asks for a roadmap in an incompatible domain.
    // Example: BAC LETTRES asking "roadmap cybersecurity"
    // ============================================================
    const bacType = this.sessionStudentData.bacType;
    if (bacType) {
      const isAllowed = this.ragService['profileFilter'].isDomainAllowed(
        domainField,
        bacType,
      );
      if (!isAllowed) {
        this.logger.warn(
          `Roadmap domain ${domainField} not allowed for BAC ${bacType}`,
        );
        return lang === 'ar'
          ? `❌ هذا المجال غير متوافق مع شعبتك (${bacType}). حاول مجال آخر.`
          : `❌ Ce domaine n'est pas compatible avec ton bac (${bacType}). Essaie un autre domaine.`;
      }
    }

    // Build complete JSON-driven roadmap in required markdown structure.
    // Wrap everything in try/catch to never return 500
    try {
      return this.buildSafeRoadmap(domainField, lang);
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Roadmap generation failed for ${domainField}: ${errMsg}`,
      );

      // Return generic fallback instead of crashing
      return lang === 'ar'
        ? `🗺️ **خريطة الطريق ${domainField}**\n\nعذراً، لم نتمكن من تحميل خريطة الطريق الكاملة.\n\nيرجى المحاولة مرة أخرى أو طرح سؤال عام عن هذا المجال.`
        : `🗺️ **${domainField} Roadmap**\n\nSorry, we couldn't load the complete roadmap.\n\nPlease try again or ask a general question about this field.`;
    }
  }

  /**
   * Build safe roadmap with normalized data and fallbacks
   */
  private buildSafeRoadmap(domainField: string, lang: 'fr' | 'ar'): string {
    // Generate roadmaps with full error handling
    let beginner: any, intermediate: any, advanced: any;
    const finalDomainField = domainField;

    try {
      beginner = this.dynamicRoadmap.generateSpecificRoadmap(
        finalDomainField,
        'beginner',
      );
    } catch (e) {
      this.logger.error(
        `Failed to generate beginner roadmap for ${finalDomainField}:`,
        e,
      );
      beginner = this.createEmptyRoadmap(finalDomainField, 'beginner');
    }

    try {
      intermediate = this.dynamicRoadmap.generateSpecificRoadmap(
        finalDomainField,
        'intermediate',
      );
    } catch (e) {
      this.logger.error(
        `Failed to generate intermediate roadmap for ${finalDomainField}:`,
        e,
      );
      intermediate = this.createEmptyRoadmap(finalDomainField, 'intermediate');
    }

    try {
      advanced = this.dynamicRoadmap.generateSpecificRoadmap(
        finalDomainField,
        'advanced',
      );
    } catch (e) {
      this.logger.error(
        `Failed to generate advanced roadmap for ${finalDomainField}:`,
        e,
      );
      advanced = this.createEmptyRoadmap(finalDomainField, 'advanced');
    }

    // Normalize all roadmap data with safe defaults
    const safeBeginner = this.normalizeRoadmapData(beginner);
    const safeIntermediate = this.normalizeRoadmapData(intermediate);
    const safeAdvanced = this.normalizeRoadmapData(advanced);

    // Load domain data from JSON
    const domainsFilePath = path.join(process.cwd(), 'data', 'domains.json');
    let domainFromJson: any = null;
    try {
      const domainsRaw = fs.readFileSync(domainsFilePath, 'utf-8');
      const parsed = JSON.parse(domainsRaw);
      domainFromJson =
        (parsed?.domains || []).find(
          (d: any) =>
            String(d?.field || '').trim() === String(finalDomainField).trim(),
        ) || null;
    } catch (e) {
      this.logger.error('Failed to load domain from JSON:', e);
    }

    // Safe extraction of domain properties
    const demand = domainFromJson?.demand_in_tunisia || '';
    const futureOutlook = domainFromJson?.future_outlook || '';
    const unemploymentRisk = domainFromJson?.unemployment_risk || '';
    const allSkills = domainFromJson?.skills || [];
    const allTools = domainFromJson?.tools || [];

    const title =
      lang === 'ar'
        ? `# 🚀 ${finalDomainField}`
        : `# 🚀 ${finalDomainField} Development Roadmap`;

    const overviewHeader = '## 📌 Overview';

    // Safe format phase with full fallbacks
    const formatPhase = (p: any, emoji: string, levelName: string): string => {
      // Ensure p has safe defaults
      const safeP = this.normalizeRoadmapData(p);

      if (!safeP.phases || safeP.phases.length === 0) {
        return lang === 'ar'
          ? `_المحتوى قيد التطوير..._`
          : `_Content coming soon..._`;
      }

      const phaseBlocks = safeP.phases.map((ph: any, idx: number) => {
        const skills =
          (ph.skills || []).map((s: string) => `• ${s}`).join('\n') ||
          (lang === 'ar' ? '• —' : '• —');
        const projects =
          (ph.projects || []).map((s: string) => `• ${s}`).join('\n') ||
          (lang === 'ar' ? '• —' : '• —');
        const res =
          (ph.resources || []).map((r: string) => `• ${r}`).join('\n') ||
          (lang === 'ar' ? '• —' : '• —');
        const ms =
          (ph.milestones || []).map((m: string) => `• ${m}`).join('\n') ||
          (lang === 'ar' ? '• —' : '• —');

        return (
          `### ${emoji} ${ph.title || (lang === 'ar' ? `المرحلة ${idx + 1}` : `Phase ${idx + 1}`)}\n` +
          `* ${lang === 'ar' ? 'المدة' : 'Duration'}: ${ph.duration || (lang === 'ar' ? 'غير محدد' : 'Not specified')}\n\n` +
          `#### 🧩 ${lang === 'ar' ? 'المهارات' : 'Skills'}\n${skills}\n\n` +
          `#### 📁 ${lang === 'ar' ? 'المشاريع' : 'Projects'}\n${projects}\n\n` +
          `#### 📚 ${lang === 'ar' ? 'الموارد' : 'Resources'}\n${res}\n\n` +
          `#### 🎯 ${lang === 'ar' ? 'الإنجازات' : 'Milestones'}\n${ms}`
        );
      });

      return phaseBlocks.join('\n\n');
    };

    // Safe formatting of lists
    const coreSkills: string[] = Array.from(new Set(allSkills as string[]));
    const tools: string[] = Array.from(new Set(allTools as string[]));

    const formatList = (items: string[], emptyMsg: string) => {
      if (!items || items.length === 0) return `• ${emptyMsg}`;
      return items.map((s: string) => `• ${s}`).join('\n');
    };

    // Safe certifications collection
    const allCertifications: string[] = [
      ...(safeBeginner.certifications || []),
      ...(safeIntermediate.certifications || []),
      ...(safeAdvanced.certifications || []),
    ];
    const uniqueCerts: string[] = Array.from(new Set(allCertifications));

    // Safe career paths collection
    const allCareerPaths: string[] = [
      ...(safeBeginner.careerPaths || []),
      ...(safeIntermediate.careerPaths || []),
      ...(safeAdvanced.careerPaths || []),
    ];
    const uniqueCareerPaths: string[] = Array.from(new Set(allCareerPaths));

    const md =
      `${title}\n\n` +
      `${overviewHeader}\n\n` +
      `* ${demand ? `Demand in Tunisia: ${demand}` : 'Demand in Tunisia: —'}\n` +
      `* ${futureOutlook ? `Future outlook: ${futureOutlook}` : 'Future outlook: —'}\n` +
      `* ${unemploymentRisk ? `Unemployment risk: ${unemploymentRisk}` : 'Unemployment risk: —'}\n\n` +
      `## 🛠 ${lang === 'ar' ? 'المهارات الأساسية' : 'Core Skills'}\n` +
      `${formatList(coreSkills, lang === 'ar' ? 'لم يتم تحديد المهارات بعد' : 'No skills specified yet')}\n\n` +
      `## ⚙ ${lang === 'ar' ? 'الأدوات' : 'Tools'}\n` +
      `${formatList(tools, lang === 'ar' ? 'لم يتم تحديد الأدوات بعد' : 'No tools specified yet')}\n\n` +
      `## 🌱 ${lang === 'ar' ? 'المستوى المبتدئ' : 'Beginner Level'}\n` +
      `${formatPhase(safeBeginner, '🌱', 'Beginner')}\n\n` +
      `## 🚀 ${lang === 'ar' ? 'المستوى المتوسط' : 'Intermediate Level'}\n` +
      `${formatPhase(safeIntermediate, '🚀', 'Intermediate')}\n\n` +
      `## 🏆 ${lang === 'ar' ? 'المستوى المتقدم' : 'Advanced Level'}\n` +
      `${formatPhase(safeAdvanced, '🏆', 'Advanced')}\n\n` +
      `## 🎓 ${lang === 'ar' ? 'الشهادات' : 'Certifications'}\n` +
      `${formatList(uniqueCerts, lang === 'ar' ? 'الشهادات قيد الإضافة' : 'Certifications coming soon')}\n\n` +
      `## 💼 ${lang === 'ar' ? 'المسارات المهنية' : 'Career Paths'}\n` +
      `${formatList(uniqueCareerPaths, lang === 'ar' ? 'المسارات قيد الإضافة' : 'Career paths coming soon')}`;

    return md;
  }

  /**
   * Create empty roadmap structure as fallback
   */
  private createEmptyRoadmap(domain: string, level: string): any {
    return {
      domain,
      level,
      phases: [],
      totalDuration: 'TBD',
      prerequisites: [],
      certifications: [],
      careerPaths: [],
    };
  }

  /**
   * Normalize roadmap data with safe defaults
   */
  private normalizeRoadmapData(data: any): any {
    if (!data) {
      return {
        phases: [],
        certifications: [],
        careerPaths: [],
        totalDuration: '',
        prerequisites: [],
      };
    }

    return {
      phases: data.phases || [],
      certifications: data.certifications || [],
      careerPaths: data.careerPaths || data.career_paths || [],
      totalDuration: data.totalDuration || data.duration || '',
      prerequisites: data.prerequisites || [],
      domain: data.domain || '',
      level: data.level || '',
    };
  }

  // ============================================================
  // 💰 SALARY GENERATOR
  // ============================================================
  private salaryGenerator(
    message: string,
    lang: 'fr' | 'ar',
    effectiveDomain?: string | null,
  ): string {
    const domain = this.getEffectiveDomain(message, effectiveDomain);

    const jobs = this.ragService.getJobsByField(domain || '');

    if (jobs.length === 0) {
      return lang === 'ar'
        ? '💰 ما عنديش معلومات رواتب لهذا المجال.'
        : "💰 Pas d'infos salaires pour ce domaine.";
    }

    const blocks: string[] = [];
    if (lang === 'ar') blocks.push('💰 **الرواتب في هذا المجال:**\n');
    else blocks.push('💰 **Salaires dans ce domaine:**\n');

    jobs.slice(0, 3).forEach((j) => {
      const salary = j.salary_level
        ? this.salaryLabel(j.salary_level, lang)
        : lang === 'ar'
          ? '800 - 1500 دينار'
          : '800 - 1500 DT';
      const senior =
        j.senior_salary || (lang === 'ar' ? '2000+ دينار' : '2000+ DT');
      if (lang === 'ar') {
        blocks.push(`**${j.title}**\n• مبتدئ: ${salary}\n• خبير: ${senior}\n`);
      } else {
        blocks.push(
          `**${j.title}**\n• Junior: ${salary}\n• Senior: ${senior}\n`,
        );
      }
    });

    return blocks.join('\n');
  }

  private salaryLabel(level: string, lang: 'fr' | 'ar'): string {
    const labels: Record<string, Record<string, string>> = {
      Low: { ar: '800 - 1200 دينار', fr: '800 - 1200 DT' },
      Medium: { ar: '1500 - 2500 دينار', fr: '1500 - 2500 DT' },
      High: { ar: '2500 - 4000 دينار', fr: '2500 - 4000 DT' },
    };
    return labels[level]?.[lang] || level;
  }

  // ============================================================
  // 🧠 DOMAIN-AWARE FOLLOW-UP
  // ============================================================
  private buildDomainFollowUp(
    domainOrInterest: string | null | undefined,
    lang: 'fr' | 'ar',
  ): string {
    if (!domainOrInterest) {
      return lang === 'ar' ? 'شنو المجال اللي تحب؟' : 'Quel domaine veux-tu ?';
    }

    const memory = this.getMemory();
    const asked = memory.lastQuestionsAsked || [];

    // Map interest back to domain key for followups
    const interestToDomain: Record<string, string> = {
      tech: 'IT',
      sport: 'SPORT',
      health: 'HEALTH',
      business: 'BUSINESS',
      art: 'ART',
      languages: 'LANGUAGES',
      engineering: 'ENGINEERING',
    };

    const domainKey =
      interestToDomain[domainOrInterest] || domainOrInterest.toUpperCase();
    const followups = DOMAIN_FOLLOWUPS[domainKey] || {
      ar: ['تحب نشوفلك برامج ولا خدمات؟'],
      fr: ['Tu veux voir des programmes ou des métiers ?'],
    };

    const questions = followups[lang === 'ar' ? 'ar' : 'fr'];
    const fresh = questions.filter((q) => !asked.includes(q));
    const chosen =
      fresh.length > 0
        ? fresh[Math.floor(Math.random() * fresh.length)]
        : questions[0];
    this.trackAskedQuestion(chosen);

    return `👉 ${chosen}`;
  }

  // ============================================================
  // 🧠 MEMORY HELPERS
  // ============================================================

  private trackAskedQuestion(question: string): void {
    const e = this.sessionStudentData.lastQuestionsAsked || [];
    this.sessionStudentData.lastQuestionsAsked = [...e, question].slice(-6);
  }

  private getMemory(): AiMemory {
    return {
      interest: this.sessionStudentData.interest,
      difficulty: this.sessionStudentData.difficulty,
      preferredDomain: this.sessionStudentData.preferredDomain,
      refinedDomain: this.sessionStudentData.refinedDomain,
      journeyStep: this.getJourneyStep(),
      rejectedDomains: this.sessionStudentData.rejectedDomains || [],
      lastQuestionsAsked: this.sessionStudentData.lastQuestionsAsked || [],
    };
  }

  private getJourneyStep(): AiMemory['journeyStep'] {
    if (
      !this.sessionStudentData.interest &&
      !this.sessionStudentData.preferredDomain
    )
      return 'identify_interest';
    if (!this.sessionStudentData.refinedDomain) return 'refine_domain';
    if (!this.sessionStudentData.difficulty) return 'suggest_options';
    return 'give_decision';
  }

  private resolveEffectiveInterest(message: string): string | undefined {
    const rejected = this.getMemory().rejectedDomains || [];
    const explicitInterest = this.detectDynamicIntent(message);
    if (explicitInterest)
      return rejected.includes(explicitInterest) ? undefined : explicitInterest;
    const memInterest =
      this.sessionStudentData.interest ||
      this.sessionStudentData.preferredDomain;
    return memInterest && !rejected.includes(memInterest)
      ? memInterest
      : undefined;
  }

  /**
   * Lettres / humanities BAC must not keep a stale tech session when ranking programs/jobs.
   * Explicit tech keywords in this message still resolve normally.
   */
  private resolveInterestIgnoringStaleTech(
    message: string,
  ): string | undefined {
    if (
      this.isHumanitiesBac(this.sessionStudentData.bacType) &&
      !this.messageExplicitlyWantsTech(message)
    ) {
      return undefined;
    }
    return this.resolveEffectiveInterest(message);
  }

  private memoryInterestLooksTech(interest: string | null): boolean {
    if (!interest?.trim()) return false;
    const x = interest.trim().toUpperCase();
    return (
      x === 'IT' ||
      x === 'TECH' ||
      /INFO|INFORMATIQUE|CYBER|DATA|DEV|WEB/i.test(interest)
    );
  }

  private detectDynamicIntent(message: string): string | null {
    if (!message) return null;
    const field = detectField(message);
    if (field) return field === 'it' ? 'tech' : field;

    const m = normalizeText(message);
    const h = (k: string[]) => k.some((kw) => m.includes(normalizeText(kw)));
    if (
      h([
        'informatique',
        'informatia',
        'dev',
        'développement',
        'programmation',
        'software',
        'réseau',
        'reseau',
        'cyber',
        'data',
        'ia',
        'ai',
        'it',
        'tech',
        'coding',
        'برمجة',
        'تكنولوجيا',
        'ديف',
        'اعلامية',
        'معلوماتية',
        'frontend',
        'backend',
        'fullstack',
        'web',
        'mobile',
      ])
    )
      return 'tech';
    if (
      h([
        'sport',
        'kiné',
        'kine',
        'football',
        'basket',
        'tennis',
        'رياضة',
        'سبور',
        'تدريب',
      ])
    )
      return 'sport';
    if (
      h([
        'médecine',
        'medecine',
        'santé',
        'sante',
        'pharmacie',
        'infirmier',
        'طب',
        'صحة',
        'تمريض',
      ])
    )
      return 'health';
    if (
      h([
        'business',
        'gestion',
        'commerce',
        'finance',
        'marketing',
        'économie',
        'economie',
        'comptabilité',
        'comptabilite',
        'تجارة',
        'أعمال',
        'محاسبة',
      ])
    )
      return 'business';
    if (
      h([
        'art',
        'design',
        'architecture',
        'graphisme',
        'mode',
        'فن',
        'تصميم',
        'عمارة',
      ])
    )
      return 'art';
    return null;
  }

  private isGreeting(message: string): boolean {
    return /^(salut|bonjour|hello|hi|hey|صباح|مساء|سلام|bienvenue|اهلا)/i.test(
      message.toLowerCase().trim(),
    );
  }

  // ============================================================
  // 🧠 LEGACY HELPERS
  // ============================================================

  private extractStudentDataFromMessage(message: string): Partial<StudentData> {
    const r: Partial<StudentData> = {};
    const m = message.toLowerCase();
    const sc = m.match(/(?:score|note|moyenne|معدل)\s*[:\\-]*\s*(\d+)/i);
    if (sc) {
      const n = Number(sc[1]);
      if (n > 0 && n < 1000) r.score = n;
    }
    const bc = m.match(/\b(?:bac|baccalaureat)\s*[:\\-]*\s*([\w\-]+)/i);
    if (bc) r.bacType = bc[1].trim();
    return r;
  }

  private mergeSessionStudentData(incoming?: Partial<StudentData>): void {
    if (!incoming) return;
    if (typeof incoming.score === 'number' && Number.isFinite(incoming.score))
      this.sessionStudentData.score = incoming.score;
    if (incoming.bacType?.trim()) {
      const nextBac = incoming.bacType.trim();
      const prevBac = this.sessionStudentData.bacType?.trim();
      if (prevBac && normalizeText(prevBac) !== normalizeText(nextBac)) {
        this.sessionStudentData.interest = undefined;
        this.sessionStudentData.preferredDomain = undefined;
        this.sessionStudentData.refinedDomain = undefined;
        this.conversationMemory.interest = null;
        this.conversationMemory.domain = null;
        this.conversationMemory.subInterest = null;
        this.conversationMemory.preferredTrack = null;
        this.conversationMemory.preferredFields = [];
        this.conversationMemory.rejectedTracks = [];
      }
      this.sessionStudentData.bacType = nextBac;
    }
    if (incoming.interest?.trim())
      this.sessionStudentData.interest = incoming.interest.trim();
    if (incoming.difficulty)
      this.sessionStudentData.difficulty = incoming.difficulty;
    if (incoming.refinedDomain?.trim())
      this.sessionStudentData.refinedDomain = incoming.refinedDomain.trim();
    if (incoming.journeyStep)
      this.sessionStudentData.journeyStep = incoming.journeyStep;
    if (incoming.preferredDomain?.trim()) {
      this.sessionStudentData.preferredDomain = incoming.preferredDomain.trim();
      this.sessionStudentData.interest = incoming.preferredDomain.trim();
    }
    if (incoming.rejectedDomains?.length) {
      const es = new Set(this.sessionStudentData.rejectedDomains || []);
      incoming.rejectedDomains.forEach((d) => {
        if (d.trim()) es.add(d.trim());
      });
      this.sessionStudentData.rejectedDomains = Array.from(es);
    }
    if (incoming.name?.trim())
      this.sessionStudentData.name = incoming.name.trim();
    if (incoming.selectedFiliere?.trim())
      this.sessionStudentData.selectedFiliere = incoming.selectedFiliere.trim();
    if (incoming.language) this.sessionStudentData.language = incoming.language;
  }

  private syncMemoryToSessionData(): void {
    const m = this.conversationMemory;
    if (m.interest && !this.sessionStudentData.interest) {
      if (
        this.isHumanitiesBac(this.sessionStudentData.bacType) &&
        this.memoryInterestLooksTech(m.interest)
      ) {
        /* do not inject IT into Lettres session */
      } else {
        this.sessionStudentData.interest = m.interest;
        this.sessionStudentData.preferredDomain = m.interest;
      }
    }
    if (
      (m.difficulty === 'easy' || m.difficulty === 'challenge') &&
      !this.sessionStudentData.difficulty
    )
      this.sessionStudentData.difficulty = m.difficulty;
    if (m.preferredTrack && !this.sessionStudentData.refinedDomain)
      this.sessionStudentData.refinedDomain = m.preferredTrack;
    if (m.rejectedTracks.length > 0) {
      const cr = this.sessionStudentData.rejectedDomains || [];
      const nr = m.rejectedTracks.filter((r) => !cr.includes(r));
      if (nr.length > 0)
        this.sessionStudentData.rejectedDomains = [...cr, ...nr];
    }
  }

  resetMemory(): void {
    this.conversationMemory = this.memoryService.initializeMemory();
    this.sessionStudentData = {};
  }

  getConversationMemory(): ConversationMemory {
    return { ...this.conversationMemory };
  }
}
