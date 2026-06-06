import { Injectable } from '@nestjs/common';

export type AdvisorIntent =
  | 'ask_programs' // أي تخصص, شنوّا نقرا, أي fac
  | 'ask_jobs' // شنوّا خدمة, فرص العمل, job carrière
  | 'ask_skills' // شنوّا skills, لازم نتعلم, compétences
  | 'ask_comparison' // ولا, vs, مقارنة, خير بين
  | 'ask_roadmap' // كيفاش نبدأ, roadmap, تعلم
  | 'ask_salary' // قداش نخلص, salaire, نجم نخلص
  | 'ask_requirements' // شروط, conditions, prérequis
  | 'ask_definition' // شنية X, ما هو X, Explain X, عرفلي X
  | 'rejection' // ما نحبش X
  | 'greeting' // سلام, bonjour
  | 'general';

@Injectable()
export class IntentDetectorService {
  detectIntent(message: string): AdvisorIntent {
    const normalized = message.toLowerCase().trim();
    if (!normalized) return 'general';

    // ============================================================
    // 1. REJECTION — ما نحبش X
    // ============================================================
    if (
      /ما نحبش|مانحبش|manhebch|ma nhebch|ma n7ebch|موش|مش/i.test(normalized)
    ) {
      return 'rejection';
    }

    // ============================================================
    // 2. GREETING — only if nothing substantive after the hello
    //    (e.g. "salem n7eb domaine..." must not be swallowed as greeting)
    // ============================================================
    const greetingLead =
      /^(salut\b|bonjour\b|hello\b|hi\b|hey\b|صباح|مساء|سلام|salem\b|سلام\s+عليكم|بienvenue\b|اهلا|أهلا)/i;
    if (greetingLead.test(normalized)) {
      const afterHello = normalized
        .replace(greetingLead, '')
        .replace(/^[,!\s]+/, '')
        .trim();
      if (!afterHello || afterHello.length < 6) {
        return 'greeting';
      }
    }

    // ============================================================
    // 2.5. DEFINITION/EXPLANATION — شنية X, ما هو X, Explain X
    //      MUST be EARLY to prevent "الذكاء الاصطناعي" from matching programs
    // ============================================================
    if (this.isDefinitionQuestion(normalized)) {
      return 'ask_definition';
    }

    // ============================================================
    // 3. COMPARISON (highest priority after greeting/rejection)
    //    طب أو صيدلة, web ولا data, cyber vs dev, مقارنة
    // ============================================================
    if (this.isComparison(normalized)) {
      return 'ask_comparison';
    }

    // ============================================================
    // 4. SALARY QUESTIONS
    //    قداش نجم نخلص, salaire cyber, freelance web salaire
    // ============================================================
    if (
      this.hasAnyWord(normalized, [
        'salaire',
        'salary',
        'pay',
        'paid',
        'remuneration',
        'rémunération',
        'نخلص',
        'ناخذ',
        'قداش',
        'فلوس',
        'أجور',
        'اجور',
        'راتب',
        'مرتب',
        'combien',
        'how much',
      ])
    ) {
      return 'ask_salary';
    }

    // ============================================================
    // 5. REQUIREMENTS / ADMISSION CONDITIONS
    //    شروط, prérequis, conditions admission, هل نجم, ماذا يحتاج
    // ============================================================
    if (this.isRequirementsQuestion(normalized)) {
      return 'ask_requirements';
    }

    // ============================================================
    // 6. ROADMAP QUESTIONS (BEFORE jobs - "مسار مهني" should match roadmap)
    //    كيفاش نبدأ, roadmap cyber, تعلم web step by step
    // ============================================================
    if (this.isRoadmapQuestion(normalized)) {
      return 'ask_roadmap';
    }

    // ============================================================
    // 7. JOB / CAREER QUESTIONS (AFTER roadmap)
    //    carrière, débouchés, métiers, opportunités, travail
    //    شنوّا خدمة cyber, فرص العمل في الصحة
    // ============================================================
    if (this.isJobQuestion(normalized)) {
      return 'ask_jobs';
    }

    // ============================================================
    // 8. SKILLS QUESTIONS
    //    skills, لازم نتعلم, frontend, backend, technologies
    // ============================================================
    if (this.isSkillsQuestion(normalized)) {
      return 'ask_skills';
    }

    // ============================================================
    // 9. PROGRAM QUESTIONS (default orientation)
    //    أي تخصص إعلامية, شنوّا نقرا في santé, أي fac مع معدلي
    // ============================================================
    if (this.isProgramQuestion(normalized)) {
      return 'ask_programs';
    }

    if (
      /\b(score|moyenne|fg|moy)\b.*\b(chnowa|najem|njm|faire|choisir|orientation|programme|filiere)\b/i.test(
        normalized,
      )
    ) {
      return 'ask_programs';
    }

    // Score-based inquiry without domain keywords
    if (
      /(chnowa|شنو|اشنو|شنوا|اقترح|تنصحني|najem|njm|قداش|قادر)\b.*\b(باك|bac|moyenne|score|\d{2}[.,]?\d{0,2})/i.test(
        normalized,
      )
    ) {
      return 'ask_programs';
    }

    // ============================================================
    // 10. DEFAULT — general
    // ============================================================
    return 'general';
  }

  // ============================================================
  // DETECTION HELPERS
  // ============================================================

  private hasAnyWord(text: string, words: string[]): boolean {
    return words.some((w) => text.includes(w));
  }

  /**
   * Detect definition/explanation questions:
   * - شنية X (what is X in Tunisian Arabic)
   * - ما هو X, شنو X (what is X in Standard Arabic)
   * - Explain X, What is X, Define X
   * - عرفلي X (explain X to me)
   * - Describe X, Tell me about X
   * IMPORTANT: Must NOT match programs/jobs questions like "أي تخصص"
   */
  private isDefinitionQuestion(text: string): boolean {
    // Pattern 1: شنية X, اشنية X (Tunisian dialect - What is X)
    if (/^(شنية|اشنية|شنيه|شنيا)\s+/i.test(text)) return true;

    // Pattern 2: ما هو X, شنو X, اشنو X (Standard Arabic - What is X)
    if (/^(ما\s+هو|شنو|اشنو|شنوا|ما\s+هي)\s+/i.test(text)) return true;

    // Pattern 3: English - Explain X, Define X, What is X, Tell me about X
    const explanationWords = [
      'explain ',
      'what is ',
      'what are ',
      'define ',
      'describe ',
      'tell me about ',
      'definition of ',
      'difference between ',
    ];
    if (explanationWords.some((w) => text.startsWith(w))) return true;

    // Pattern 4: French - Expliquer X, Qu'est-ce que X, Définir X
    const frenchExplanations = [
      "c'est quoi ",
      "c'est quoi ",
      "qu'est-ce que ",
      'expliquer ',
      'explique ',
      'définir ',
      'definir ',
      'décrire ',
      'decrire ',
      'différence entre ',
      'difference entre ',
      'parle-moi de ',
      'parle moi de ',
      'dis-moi ce que ',
    ];
    if (frenchExplanations.some((w) => text.startsWith(w))) return true;

    // Pattern 5: عرفلي X, شرحلي X (explain to me - Tunisian/Standard)
    if (/(عرفلي|شرحلي|شرح|عرفني|شرحني)\s+/i.test(text)) return true;

    // Pattern 6: In mid-sentence with explicit markers
    // "أخبرني عن الذكاء الاصطناعي" (tell me about AI)
    if (
      /(أخبرني\s+عن|اخبرني\s+عن|حدثني\s+عن|ارجع\s+لي|تعريف\s+لـ|تعريف\s+ل)\s+/i.test(
        text,
      )
    )
      return true;

    // Pattern 7: Standalone domain name without action words
    // Should NOT be a definition (e.g., just "AI" or "Machine Learning")
    // This is NOT a definition question - just a mention
    // So we don't match pure domain names

    return false;
  }

  /**
   * Detect comparison: ولا / ou / أو / vs / مقارنة / خير
   */
  private isComparison(text: string): boolean {
    // Direct comparison words
    const comparisonWords = [
      'مقارنة',
      'قارن',
      'فرق',
      'différence',
      'difference',
      'comparer',
      'comparaison',
      'compar',
      'comparison',
      'vs',
      'versus',
    ];
    if (comparisonWords.some((w) => text.includes(w))) return true;

    // ولا / ou / أو / wala pattern: "X ولا Y", "X ou Y", "X أو Y"
    const twoItemSeparator =
      /(.+[^\w\s]\s*|\b)(ولا|ou|أو|او|wala|walou|or|vs)(\s+.+)/i;
    if (twoItemSeparator.test(text)) return true;

    // خير بين / أفضل بين
    if (
      /(خير\s+بين|أفضل\s+بين|افضل\s+بين|a[d7]sen\s+bin|ahsen\s+bin|meilleur\s+entre)/i.test(
        text,
      )
    )
      return true;

    // "X ولا Y" Tunisian: أي meilleur, شنو الأحسن, منيح, mnih
    if (
      /(أي[هم]ما|شنو[هم]ما|ليهو|اللي)\s+(أحسن|احسن|افضل|أفضل|منيح|mnih|a7sen|ahsen)\b/i.test(
        text,
      )
    )
      return true;

    // "difference between X and Y"
    if (/\b(différence|difference|فرق|الفرق)\s+(entre|بين|بينات)\b/i.test(text))
      return true;

    // "better: X or Y"
    if (/\b(better|meilleur|أفضل|احسن)\s*[:].*\b(or|ou|ولا|أو)\b/i.test(text))
      return true;

    return false;
  }

  /**
   * Detect requirements/admission condition questions:
   * شروط, prérequis, conditions, admission requirements, هل نجم
   * شنو يحتاج, what certificate, quel diplôme nécessaire
   */
  private isRequirementsQuestion(text: string): boolean {
    const reqKeywords = [
      // Arabic
      'شروط',
      'شرط',
      'مطلوب',
      'المطلوب',
      'اللازم',
      'ضروري',
      'necessary',
      'obligatoire',
      'obligation',
      // French
      'prérequis',
      'prerequis',
      'pré-requis',
      'condition',
      'conditions',
      "condition d'admission",
      "condition d'admission",
      'requis',
      // Tunisian: هل نجم, هل نستحق
      'نحتاج',
      'يلزم',
      'يلزمني',
      'يشترط',
      'تتطلب',
      // English
      'requirement',
      'requirements',
      'admission requirement',
      'what do i need',
      'what it takes',
    ];
    if (reqKeywords.some((w) => text.includes(w))) return true;

    // "هل نجم" + program
    if (
      /\b(هل\s+)?(ن[ج‍]?م|najem|njm|najam|najm)\b.*\b(ندخل|نقرا|دخول|دخلة)\b/i.test(
        text,
      )
    )
      return true;

    // "ماذا يحتاج" / "شنو يحتاج"
    if (/شنو[ّاا]?\s+(يحتاج|تحتاج|necessaire|يلزم)/i.test(text)) return true;
    if (/ماذا\s+(يحتاج|تحتاج|يلزم)/i.test(text)) return true;

    // quel diplome, quel niveau
    if (
      /\b(quel|quelle)\s+(dipl[oô]me|niveau|bac|formation)\s+(est|faut|necessaire|obligatoire)\b/i.test(
        text,
      )
    )
      return true;

    return false;
  }

  /**
   * Detect job/career questions:
   * carrière, débouchés, métiers, opportunités, travail
   * شنوّا خدمة, job, métier, فرص العمل
   */
  private isJobQuestion(text: string): boolean {
    // PART 3: Career terms MUST trigger ask_jobs
    // These are checked BEFORE skills to prevent "carrière en technologie" → ask_skills
    const careerKeywords = [
      // French career terms
      'carrière',
      'carriere',
      'débouchés',
      'debouches',
      'débouché',
      'debouche',
      'métiers',
      'metiers',
      'métier',
      'metier',
      'opportunités',
      'opportunites',
      'opportunité',
      'opportunite',
      'travail',
      // Arabic career terms
      'خدمة',
      'يخدم',
      'خدم',
      'مهنة',
      'مهني',
      'شغلة',
      'شغل',
      'وظيفة',
      'وظف',
      'فرص العمل',
      'فرص',
      'آفاق',
      'افاق',
      'مستقبل مهني',
      'مستقبل',
      'سوق العمل',
      'mosta9bel',
      'most9bel',
      'mostaqbel',
      'moustakbel',
      'mostakbel',
      // French
      'job',
      'emploi',
      'avenir professionnel',
      'profession',
      // English
      'career',
      'occupation',
      'work as',
    ];
    if (careerKeywords.some((w) => text.includes(w))) return true;

    // Pattern: شنوّا + خدمة/يخدم + job title
    if (/شنو[ّاا]?\s+(خدمة|يخدم|خدم)/i.test(text)) return true;

    // "tell me about" + job title
    if (
      /\b(tell\s+me\s+about|parle[-\s]?moi\s+(du|de\s+la|des?)|décris|décrire|describe)\s+/i.test(
        text,
      )
    )
      return true;

    // "c'est quoi le métier de" / "c'est quoi le travail de"
    if (
      /(c[']est\s+quoi|c[']est\s+comment|qu[']est-ce\s+que)\s+(le\s+)?(m[ée]tier|travail|job|profession)/i.test(
        text,
      )
    )
      return true;

    // Specific job title mention: "data scientist chnowa yaamel", "cybersecurity شنو"
    if (
      /(data\s+scientist|cyber|cybersécurité|cybersecurity|développeur|developpeur|dev|web\s+developer|fullstack|data\s+analyst|data\s+engineer|devops|administrateur réseau|admin réseau|network admin|ingénieur|ingenieur réseau|cloud architect|security analyst|pentester|ethical hacker|ui\s*\/?\s*ux|product manager|project manager|chef de projet|consultant|analyste)\s*(c[']est|هو|hiya|شنو|شنوا|اشنو|chnowa|chneya|yaamel|يعمل|تخدم)/i.test(
        text,
      )
    )
      return true;

    // Tunisian job-seeking patterns: "شنوّا خدمة في + domain"
    if (
      /شنو[ّاا]?\s+(خدمة|يخدم|خدم|شغلة|شغل|وظيفة)\s+(في|ف|fi|f)\s+/i.test(text)
    )
      return true;

    // "chnowa service + domain"
    if (
      /\b(chnowa|chneya|chounou|شنو|اشنو)\s+(service|khidma|خدما)\b/i.test(text)
    )
      return true;

    // "what does a X do" / "que fait un X"
    if (
      /\b(que\s+fait|what\s+does\s+a|c[']est\s+quoi|ma3na|معنى|ya3ni|يعني)\s+(un|une|le\s+|)\b.{3,30}/i.test(
        text,
      )
    )
      return true;

    return false;
  }

  /**
   * Detect skills questions: skills, لازم نتعلم, frontend, backend, technologies, stack, compétences
   */
  private isSkillsQuestion(text: string): boolean {
    const skillsKeywords = [
      // Arabic
      'مهارات',
      'المهارات',
      'skill',
      'skills',
      'لازم نتعلم',
      'لازم نتعلم',
      "lazem n'tallem",
      'lazem nt3alem',
      'necessary',
      'obligatoire',
      'مطلوب',
      'المطلوب',
      'اللازم',
      'تقنيات',
      'أدوات',
      'ادوات',
      'تكنولوجيات',
      // French
      'compétence',
      'compétence',
      'competence',
      'compétences',
      'competences',
      'technologie',
      'technologies',
      'stack',
      'stack technique',
      'tool',
      'tools',
      'outil',
      'outils',
      'savoir',
      'connaissance',
      'connaissances',
      'prérequis',
      'prerequis',
      'pré-requis',
      // English
      'skill required',
      'skill needed',
      'required skill',
      'what to learn',
      'what should i learn',
      'what do i need',
      // Specific tech skills
      'frontend',
      'front-end',
      'backend',
      'back-end',
      'fullstack',
      'full-stack',
    ];
    if (skillsKeywords.some((w) => text.includes(w))) return true;

    // "شنوّا لازم" pattern
    if (/شنو[ّاا]?\s+لازم/i.test(text)) return true;

    // "lazem" + something like frontend/backend/web
    if (
      /lazem\s+(n[^ ]+|frontend|backend|web|data|dev|it|info|cyber|ai|ia)/i.test(
        text,
      )
    )
      return true;

    // Tunisian patterns: "شنو المهارات المطلوبة لـ X", "ya3ti chnya skills"
    if (
      /شنو[ّاا]?\s+(المهارات|المطلوب|اللازم|technologies|skills)\s/i.test(text)
    )
      return true;
    if (
      /\b(ya3ti|يعطي|يعطيك)\s+(chnya|شنو|chneya)\s+(skills|مهارات)\b/i.test(
        text,
      )
    )
      return true;

    // "what tech stack" / "quelle stack"
    if (
      /\b(what\s+tech\s+stack|quelle\s+stack|quel\s+stack|what\s+technolog)/i.test(
        text,
      )
    )
      return true;

    // "tools needed for" / "outils nécessaires"
    if (
      /\b(outil|tools)\s+(nécessaire|necessaire|required|needed|مطلوب)/i.test(
        text,
      )
    )
      return true;

    return false;
  }

  /**
   * Detect roadmap questions: كيفاش نبدأ, تعلم, roadmap, step by step
   */
  private isRoadmapQuestion(text: string): boolean {
    const roadmapKeywords = [
      // Arabic
      'كيفاش',
      'كيفاه',
      'كيف',
      'منين نبدأ',
      'منين نبدا',
      'نبدأ',
      'نبدا',
      'ابدأ',
      'ابدا',
      'بديت',
      'تعلم',
      'نتعلم',
      "n'apprends",
      'تتعلم',
      'يتعلم',
      'تعليم',
      'خطة',
      'خطوات',
      'خطوة',
      'مراحل',
      'مسار',
      // French
      'roadmap',
      'plan',
      'étape',
      'etape',
      'étapes',
      'etapes',
      'apprendre',
      'formation',
      'cursus',
      'parcours',
      'comment commencer',
      'par où',
      'par ou',
      'step by step',
      'step',
      'steps',
      'guide',
      'tutorial',
      'tuto',
      // English
      'how to',
      'how to start',
      'learning path',
      'path',
      // Tunisian new patterns
      'منين',
      'من وين',
      'شنو المسار',
      'شنو الخطة',
      'نبداو',
      'بداية',
      'بدايتي',
    ];
    if (roadmapKeywords.some((w) => text.includes(w))) return true;

    // Tunisian dialect: comment apprendre + field
    if (
      /\b(kifeh|kifach|kifa7|كيفاش|كيفاه)\s+(n[^ ]+|نتعلم|تعلم|أبدا|ابدا)\b/i.test(
        text,
      )
    )
      return true;

    // "chnowa les étapes" / "شنو المراحل"
    if (
      /\b(chnowa|chnya|chneya|شنو|اشنو)\s+(ال)?(étapes?|etapes?|خطوا[ت]|مراحل)\b/i.test(
        text,
      )
    )
      return true;

    // "par ou commencer" / "par où commencer"
    if (
      /\b(par\s+o[uù]\s+|par\s+ou\s+)(commencer|débuter|debuter|start|بدا|نبدا)\b/i.test(
        text,
      )
    )
      return true;

    return false;
  }

  /**
   * Detect program/university questions: أي تخصص, شنوّا نقرا, أي fac, برنامج
   */
  private isProgramQuestion(text: string): boolean {
    // Direct program keywords (check first)
    const directProgramKeywords = [
      'تخصص',
      'filière',
      'filiere',
      'fac',
      'مدرسة',
      'école',
      'ecole',
      'جامعة',
      'université',
      'universite',
      'domaine',
      'مجال',
      'orientation',
      'توجيه',
      'programme',
      'برنامج',
      'برامج',
      'نقرا',
      'ندير',
      'نعمل',
      'نختار',
      'informatique',
      'إعلامية',
      'اعلامية',
      'santé',
      'sante',
      'صحة',
      'ingénieur',
      'ingenieur',
      'مهندس',
    ];
    if (directProgramKeywords.some((w) => text.includes(w))) return true;

    // Arabic choosing patterns
    if (
      /شنو[ّاا]?\s+(نقرا|ندير|نعمل|نختار|نحط|نعيش|programme|filiere|faculté|université)/i.test(
        text,
      )
    )
      return true;
    if (/شني?\s+(نقرا|ندير|نعمل|نختار)/i.test(text)) return true;
    if (
      /شنو[ّاا]?\s+(الجامعة|البرنامج|التخصص|الفيلار|المجال|lprogramme|filiere|specialite|fac)/i.test(
        text,
      )
    )
      return true;

    // "أي" + keyword: أي تخصص, أي fac, أي جامعة
    if (
      /أي\s+(تخصص|fac|fili[èe]re|universit[ée]|programme|مدرسة|جامعة)/i.test(
        text,
      )
    )
      return true;
    if (
      /اي\s+(تخصص|fac|fili[èe]re|universit[ée]|programme|مدرسة|جامعة)/i.test(
        text,
      )
    )
      return true;

    // "نحب X" — interest in a field
    if (
      /نحب\s+(informatique|sport|طب|صحة|تجارة|فن|رياضة|تكنولوجيا|انفورماتيك|معلومية|اعلامية)/i.test(
        text,
      )
    )
      return true;
    if (
      /nheb\s+(info|informatique|informatia|sport|tech|it|medecine|commerce|art)/i.test(
        text,
      )
    )
      return true;
    if (
      /n7eb\s+(info|informatique|informatia|sport|tech|it|medecine|commerce|art|domaine|برنامج|تخصص)/i.test(
        text,
      )
    )
      return true;
    if (/حاب\s+(informatique|sport|طب|صحة|فن|تجارة)/i.test(text)) return true;

    // "تنصحني", "شنو تنصحني", "nansahni"
    if (/(شنو|شنوا)?\s*(تنصحني|nansahni|ansahni|نصحني)/i.test(text))
      return true;

    // French choosing patterns
    if (
      /(que\s+)?(choisir|programme|fili[èe]re|quel\s+domaine|quel\s+programme)/i.test(
        text,
      )
    )
      return true;
    if (
      /je\s+(veux|voudrais|cherche)\s+(choisir|faire|un\s+programme|une\s+fili[èe]re)/i.test(
        text,
      )
    )
      return true;
    if (
      /j[']aime\s+(l[']informatique|le\s+sport|la\s+sant[ée]|les\s+affaires)/i.test(
        text,
      )
    )
      return true;

    // Direct field mention as interest (positive, no question words)
    const domainTerms = [
      'info',
      'informatique',
      'informatia',
      'it',
      'tech',
      'sport',
      'santé',
      'sante',
      'medecine',
      'médecine',
      'business',
      'commerce',
      'gestion',
      'finance',
      'art',
      'design',
      'architecture',
      'برمجة',
      'رياضة',
      'طب',
      'صحة',
      'تجارة',
      'فن',
      'فيلار',
    ];
    if (domainTerms.some((t) => text.includes(t))) {
      // Make sure it's not a job/rejection/roadmap/skills question
      if (
        !this.isJobQuestion(text) &&
        !this.isRoadmapQuestion(text) &&
        !this.isSkillsQuestion(text)
      ) {
        return true;
      }
    }

    // Tunisian: "شنو البرامج في X" / "شنو programmes في X"
    if (
      /\b(chnowa|chnya|شنو|اشنو|شنوا)\s+(programmes?|برامج?|filieres?|تخصصات?|فيلار|facultés?|ecoles?|مدارس?|جامعات?)\b/i.test(
        text,
      )
    )
      return true;

    // "what programs for bac X"
    if (
      /\b(programme|برنامج|تخصص|filiere)\s+(li|pour|avec|ب|ل|في)\s+(bac|باك)\s+/i.test(
        text,
      )
    )
      return true;

    // "أقدر نقرا" / "نقدر نقرا" / "هل أستطيع"
    if (
      /^(هل\s+)?(أقدر|نقدر|نقدرش|najem|njm|nastah|أستطيع|استطيع)\s+(نقرا|ندخل|نعمل|ندير|نختار)\b/i.test(
        text,
      )
    )
      return true;

    // Score + "what can I get" patterns
    if (
      /\d{2}[.,]?\d{0,2}\s*(moyenne|score|معدل|moy)\s*.*\b(شنو|chnowa|واش|wac|اشنو)\b/i.test(
        text,
      )
    )
      return true;

    return false;
  }

  /**
   * Extract keywords with categories from a message
   */
  extractKeywords(message: string): { category: string; value: string }[] {
    const normalized = message.toLowerCase().trim();
    const results: { category: string; value: string }[] = [];

    // Hard override: "إعلامية" must resolve to tech/IT, not media.
    // Normalize the message: remove combining marks, normalize alef/hamza variants, convert teh marbuta to heh
    const normalizedForMatch = normalized
      .normalize('NFKC')
      .replace(/[أإآءئٕ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي');
    // After normalization, "إعلامية" becomes "اعلاميه" (hamza→plain, teh→heh)
    if (
      normalizedForMatch.includes('اعلاميه') ||
      normalized.includes('اعلاميه') ||
      /اعلاميه/.test(normalizedForMatch)
    ) {
      return [{ category: 'field', value: 'tech' }];
    }

    const domainMap: Record<string, string[]> = {
      tech: [
        'info',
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
        'تقنية',
        'التقنية',
        'ديف',
        'اعلامية',
        'معلوماتية',
        'web',
        'mobile',
      ],
      sport: [
        'sport',
        'kiné',
        'kine',
        'football',
        'basket',
        'tennis',
        'رياضة',
        'سبور',
        'تدريب',
      ],
      
      // TEMP TRACE FOR ROOT CAUSE ANALYSIS
      // The actual domain matching logic is below
      health: [
        'médecine',
        'medecine',
        'santé',
        'sante',
        'pharmacie',
        'infirmier',
        'dentaire',
        'طب',
        'صحة',
        'تمريض',
        'صيدلة',
        'علاج',
      ],
      business: [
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
        'ادارة',
        'إدارة',
      ],
      art: [
        'art',
        'design',
        'architecture',
        'graphisme',
        'mode',
        'cinéma',
        'musique',
        'فن',
        'تصميم',
        'عمارة',
        'فنون',
      ],
      engineering: [
        'ingénieur',
        'ingenieur',
        'génie',
        'genie',
        'mécanique',
        'mecanique',
        'électrique',
        'electrique',
        'civil',
        'production',
        'هندسة',
        'مهندس',
        'مدني',
        'ميكانيك',
      ],
      media: [
        'média',
        'media',
        'audiovisuel',
        'journalisme',
        'communication',
        'cinéma',
        'cinema',
        'إعلام',
        'صحافة',
        'اتصال',
        'إذاعة',
        'تلفزة',
      ],
      science: [
        'science',
        'physique',
        'chimie',
        'biologie',
        'recherche',
        'laboratoire',
        'علوم',
        'كيمياء',
        'فيزياء',
        'أحياء',
        'مختبر',
      ],
      law: [
        'droit',
        'law',
        'juridique',
        'avocat',
        'justice',
        'قانون',
        'عدالة',
        'محامي',
        'قضاء',
      ],
      economy: [
        'économie',
        'economie',
        'banque',
        'finance',
        'investissement',
        'بورصة',
        'بنوك',
        'اقتصاد',
      ],
      education: [
        'éducation',
        'education',
        'enseignement',
        'professeur',
        'formation',
        'pédagogie',
        'تربية',
        'تعليم',
        'أستاذ',
        'مدرس',
        'تكوين',
      ],
    };

    for (const [domain, keywords] of Object.entries(domainMap)) {
      for (const keyword of keywords) {
        if (normalized.includes(keyword)) {
          results.push({ category: 'field', value: domain });
          break;
        }
      }
    }

    return results;
  }

  /**
   * Escape regex special characters
   */
  private escapeRegexSpecial(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * Normalize Arabic text for comparison: remove combining marks, normalize alef/hamza variants.
   */
  private normalizeArabic(text: string): string {
    return text
      .normalize('NFKC')
      .toLowerCase()
      // Normalize all alef-with-hamza variants to plain alef
      .replace(/[أإآءئٕ]/g, 'ا')
      // Teh marbuta → heh
      .replace(/ة/g, 'ه')
      // Alif maksura → yeh
      .replace(/ى/g, 'ي')
      // Remove Arabic combining marks/diacritics
      .replace(/[\u064B-\u065F\u0670\u0610-\u061A\u06D6-\u06ED]/g, '')
      // Remove tatweel
      .replace(/[ـ]/g, '')
      .trim();
  }

  /**
   * Detect domain from message using longest match first
   * FIXES: substring collision (e.g., "إعلام" matching inside "إعلامية")
   * SOLUTION: Prefers longer/more specific keywords over short generic ones
   */
  detectDomain(message: string): string | null {
    const raw = message.toLowerCase().trim();
    if (!raw) return null;

    // Normalize Arabic characters for consistent matching
    // This converts "إعلامية" (with hamza below alef U+0625) to "اعلاميه"
    // So that it matches the tech keyword "اعلامية" correctly
    const normalized = this.normalizeArabic(raw);
    if (!normalized) return null;

    const domainMap: Record<string, string[]> = {
      tech: [
        'info',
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
        'تقنية',
        'التقنية',
        'ديف',
        'اعلامية',
        'معلوماتية',
        'web',
        'mobile',
        'computer',
        'logiciel',
        'systeme',
        'système',
        'cloud',
        'intelligence artificielle',
        'machine learning',
        'programming',
      ],
      sport: [
        'sport',
        'kiné',
        'kine',
        'football',
        'basket',
        'tennis',
        'رياضة',
        'سبور',
        'تدريب',
        'fitness',
        'coaching',
        'eps',
        'éducation physique',
      ],
      health: [
        'médecine',
        'medecine',
        'santé',
        'sante',
        'pharmacie',
        'infirmier',
        'dentaire',
        'طب',
        'صحة',
        'تمريض',
        'صيدلة',
        'علاج',
        'médecin',
        'docteur',
        'medical',
        'médical',
        'hôpital',
        'hopital',
        'أسنان',
        'بيطري',
        'vétérinaire',
      ],
      business: [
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
        'ادارة',
        'إدارة',
        'management',
        'business administration',
        'affaires',
        'entrepreneuriat',
        'مقاولات',
        'ريادة',
      ],
      art: [
        'art',
        'design',
        'architecture',
        'graphisme',
        'mode',
        'cinéma',
        'musique',
        'فن',
        'تصميم',
        'عمارة',
        'فنون',
        'graphic design',
        'animation',
        'multimédia',
        'multimedia',
        'audiovisuel',
        'photographie',
        'théâtre',
        'theatre',
      ],
      engineering: [
        'ingénieur',
        'ingenieur',
        'génie',
        'genie',
        'mécanique',
        'mecanique',
        'électrique',
        'electrique',
        'civil',
        'production',
        'هندسة',
        'مهندس',
        'مدني',
        'ميكانيك',
        'electromécanique',
        'électromécanique',
        'aéronautique',
        'aeronautique',
        'énergétique',
        'energetique',
        'industriel',
        'صيانة',
        'maintenance',
      ],
      media: [
        'média',
        'media',
        'journalisme',
        'communication',
        'cinéma',
        'cinema',
        'إعلام',
        'صحافة',
        'اتصال',
        'إذاعة',
        'تلفزة',
        'presse',
        'télévision',
        'television',
        'radio',
        'publicité',
        'publicite',
        'marketing digital',
        'relations publiques',
      ],
      science: [
        'science',
        'physique',
        'chimie',
        'biologie',
        'recherche',
        'laboratoire',
        'علوم',
        'كيمياء',
        'فيزياء',
        'أحياء',
        'مختبر',
        'recherche scientifique',
        'mathematiques',
        'mathématiques',
        'math',
        'رياضيات',
        'géologie',
        'geologie',
        'astronomie',
      ],
      law: [
        'droit',
        'law',
        'juridique',
        'avocat',
        'justice',
        'قانون',
        'عدالة',
        'محامي',
        'قضاء',
        'notaire',
        'conseil juridique',
        'jurisprudence',
        'droit des affaires',
        'droit international',
      ],
      economy: [
        'économie',
        'economie',
        'banque',
        'finance',
        'investissement',
        'بورصة',
        'بنوك',
        'اقتصاد',
        'banking',
        'assurance',
        'bourse',
        'marché financier',
        'marche financier',
        'analyse financière',
        'analyse financiere',
      ],
      education: [
        'éducation',
        'education',
        'enseignement',
        'professeur',
        'formation',
        'pédagogie',
        'تربية',
        'تعليم',
        'أستاذ',
        'مدرس',
        'تكوين',
        'instituteur',
        'maître',
        'maitre',
        'enseignant',
        'éducation enfantine',
        'éducateur',
        'educateur',
      ],
    };

    // Collect ALL matches across ALL domains
    const allMatches: Array<{
      domain: string;
      keyword: string;
      length: number;
    }> = [];

    for (const [domain, keywords] of Object.entries(domainMap)) {
      for (const keyword of keywords) {
        // Normalize the keyword the same way as the input for consistent matching
        const normalizedKeyword = this.normalizeArabic(keyword);
        if (normalized.includes(normalizedKeyword)) {
          allMatches.push({ domain, keyword: normalizedKeyword, length: normalizedKeyword.length });
        }
      }
    }

    if (allMatches.length === 0) return null;

    // Sort by length (longest first), return the first (longest) match
    allMatches.sort((a, b) => b.length - a.length);
    return allMatches[0].domain;
  }
}
