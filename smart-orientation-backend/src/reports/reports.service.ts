import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

interface CareerInfo {
  title: string;
  description: string;
  demand: string;
  outlook: string;
}

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async generatePdf(reportId: number, user: { userId: number; role: string }) {
    const report = await this.prisma.recommendationReport.findUnique({
      where: { id: reportId },
      include: { student: { include: { user: true } }, orientationTest: true },
    });

    if (!report) throw new NotFoundException('Report not found');
    if (user.role !== 'ADMIN' && report.student.userId !== user.userId) {
      throw new ForbiddenException('Access denied');
    }

    const dominantDomains = Array.isArray(
      report.orientationTest?.dominantDomains,
    )
      ? report.orientationTest.dominantDomains
      : [];
    const skills = Array.isArray(report.orientationTest?.skills)
      ? report.orientationTest.skills
          .map((skill) => String(skill))
          .filter(Boolean)
      : [];

    return this.createReportPdf({
      createdAt: report.createdAt,
      student: report.student,
      summary: report.summary,
      dominantDomains,
      skills,
      recommendations: report.recommendations,
      interests: report.orientationTest?.interests ?? report.student.interests,
    });
  }

  private normalizeDomainField(domain?: any): string | null {
    const d = domain == null ? '' : String(domain).trim();
    if (!d) return null;
    if (/^general$/i.test(d)) return null;
    return d;
  }

  private isSameDomain(a: any, b: any): boolean {
    const da = this.normalizeDomainField(a);
    const db = this.normalizeDomainField(b);
    if (!da || !db) return false;
    return da.toLowerCase() === db.toLowerCase();
  }

  private getTopDominantDomains(data: { dominantDomains: any[] }): string[] {
    const list = Array.isArray(data.dominantDomains)
      ? data.dominantDomains
      : [];
    const top = list
      .map((d) => this.normalizeDomainField(d?.domain))
      .filter(Boolean) as string[];

    // Use top-1 only; fallback to top-2 if top-1 later yields no careers.
    return top.slice(0, 1);
  }

  private getFallbackTopDomains(data: { dominantDomains: any[] }): string[] {
    const list = Array.isArray(data.dominantDomains)
      ? data.dominantDomains
      : [];
    const top = list
      .map((d) => this.normalizeDomainField(d?.domain))
      .filter(Boolean) as string[];

    return top.slice(0, 2);
  }

  private domainSpecificRoadmapBullets(domainField: string, lang: 'fr' | 'ar') {
    const fr = (items: string[]) => items;
    const ar = (items: string[]) => items;

    const normalized = domainField.trim().toLowerCase();

    // Domain aliases mapping: we try to keep it robust even if domain names differ.
    const matches = (patterns: (string | RegExp)[]) =>
      patterns.some((p) =>
        typeof p === 'string'
          ? normalized.includes(p.toLowerCase())
          : p.test(domainField),
      );

    if (
      matches([
        'design',
        'arts & design',
        'graphisme',
        'graphique',
        'ux',
        'ui',
        'digital design',
      ])
    ) {
      return {
        title: lang === 'ar' ? 'مسار التصميم' : 'Roadmap Design',
        bullets:
          lang === 'ar'
            ? ar([
                'تعلم Figma خطوة بخطوة',
                'بناء Portfolio (3 مشاريع على الأقل)',
                'تطبيق UX/UI على صفحات حقيقية',
                'اختبار التصميم مع مستخدمين/أصدقاء',
                'Freelancing أو تدريب في استوديو تصميم',
              ])
            : fr([
                'Apprendre Figma et les bases UX/UI',
                'Créer un portfolio (3 projets minimum)',
                'Pratiquer UX/UI sur des cas concrets',
                'Améliorer avec retours & itérations',
                'Freelance / stage en studio ou agence',
              ]),
      };
    }

    if (matches(['cyber', 'cybersecurity', 'sécurité', 'security'])) {
      return {
        title: lang === 'ar' ? 'مسار الأمن السيبراني' : 'Roadmap Cybersecurity',
        bullets:
          lang === 'ar'
            ? ar([
                'Comprendre les réseaux (IP, DNS, ports)',
                'Linux & commandes essentielles',
                'Étudier la sécurité (OWASP, threats)',
                'Pratiquer sur des labs (CTF / TryHackMe)',
                'Certifications: Security+ / eJPT / autres',
              ])
            : fr([
                'Comprendre les réseaux (DNS, HTTP, ports)',
                'Apprendre Linux & commandes clés',
                'Sécurité offensive (ethical hacking) + OWASP',
                'Pratiquer en labs (CTF / plateformes)',
                'Passer des certifications (ex: Security+/eJPT)',
              ]),
      };
    }

    if (
      matches([
        'marketing',
        'business',
        'gestion',
        'finance',
        'economie',
        'business / management',
      ])
    ) {
      return {
        title:
          lang === 'ar'
            ? 'مسار التسويق والأعمال'
            : 'Roadmap Marketing & Business',
        bullets:
          lang === 'ar'
            ? ar([
                'Analyser ton audience & définir une stratégie',
                'Créer du contenu (social media + blog)',
                'Appliquer SEO & optimisation mots-clés',
                'Mesurer avec analytics (KPIs, dashboards)',
                'Développer un cas réel (campagne / projet)',
              ])
            : fr([
                'Analyser l’audience & définir une stratégie',
                'Créer du contenu (réseaux sociaux + blog)',
                'Appliquer le SEO & optimiser les mots-clés',
                'Suivre les KPI avec analytics',
                'Réaliser un mini-projet/cas réel',
              ]),
      };
    }

    if (
      matches(['langues', 'languages', 'lettres', 'translation', 'traduction'])
    ) {
      return {
        title: lang === 'ar' ? 'مسار اللغات' : 'Roadmap Langues',
        bullets:
          lang === 'ar'
            ? ar([
                'تقوية مهارة الكتابة والترجمة',
                'قراءة محتوى تخصصي (مقالات/كتب)',
                'تدريب ترجمة (قصير ثم أطول)',
                'تحسين النطق والتواصل (إن أمكن)',
                'مشاريع عملية: ترجمة/محتوى/تعليم',
              ])
            : fr([
                'Renforcer rédaction & traduction',
                'Lire du contenu spécialisé',
                'S’entraîner à traduire (du court au long)',
                'Améliorer communication et correction',
                'Construire un portfolio: traductions/projets',
              ]),
      };
    }

    if (
      matches([
        'santé',
        'medical',
        'health',
        'médicine',
        'medecine',
        'infirmier',
        'pharmacie',
      ])
    ) {
      return {
        title: lang === 'ar' ? 'مسار الصحة' : 'Roadmap Santé',
        bullets:
          lang === 'ar'
            ? ar([
                'أساسيات العلوم والبيولوجيا',
                'دراسة مجالات طبية حسب اهتمامك',
                'تدريب عملي (stage/observation)',
                'تعلم مهارات تشخيصية/سريرية (حسب المسار)',
                'متابعة تخصص تدريجيًا',
              ])
            : fr([
                'Bases en sciences & biologie',
                'Approfondir le domaine médical ciblé',
                'Faire un stage/observation encadrée',
                'Développer des compétences cliniques',
                'Vers la spécialisation progressive',
              ]),
      };
    }

    if (
      matches([
        'it',
        'informatique',
        'tech',
        'frontend',
        'backend',
        'data',
        'ia',
        'ai',
      ])
    ) {
      return {
        title:
          lang === 'ar'
            ? 'مسار التقنيات الرقمية'
            : 'Roadmap Informatique / Tech',
        bullets:
          lang === 'ar'
            ? ar([
                'تعلم أساسيات البرمجة (مفاهيم + تمرين يومي)',
                'بناء مشروع صغير (Front أو Back)',
                'تعلم Git + العمل ضمن مشاريع',
                'فهم قواعد البيانات والـ API',
                'إنجاز Portfolio + تدريب/تطبيقات',
              ])
            : fr([
                'Apprendre les bases de la programmation',
                'Construire un petit projet (Front/Back)',
                'Travailler Git + bonnes pratiques',
                'Comprendre bases de données & APIs',
                'Créer un portfolio + viser stage/emploi',
              ]),
      };
    }

    if (
      matches([
        'engineering',
        'genie',
        'génie',
        'mécanique',
        'mecanique',
        'electrique',
        'civil',
        'industriel',
      ])
    ) {
      return {
        title: lang === 'ar' ? 'مسار الهندسة' : 'Roadmap Ingénierie',
        bullets:
          lang === 'ar'
            ? ar([
                'أساسيات الرياضيات والفيزياء',
                'اختيار تخصص هندسي (ميكانيك/كهرباء/مدني)',
                'مشاريع تطبيقية صغيرة',
                'تعلم أدوات التحليل والحساب',
                'تدريب ميداني و مشاريع فريق',
              ])
            : fr([
                'Bases en maths & physique',
                'Choisir une spécialité (mécanique/électrique/civil)',
                'Réaliser des mini-projets appliqués',
                'Apprendre les outils d’analyse/calcul',
                'Stages terrain + travail en équipe',
              ]),
      };
    }

    // Default generic but still domain-informed (no “commencer par les bases...” sentence)
    return {
      title: lang === 'ar' ? 'مسار مهني' : 'Roadmap',
      bullets:
        lang === 'ar'
          ? ar([
              'حدّد هدفك الأول في هذا المجال',
              'اختر مهارة أساسية وابدأ بتطبيقها',
              'أنجز مشروع صغير لتقييم مستواك',
              'اطّلع على فرص تدريب أو شهادات',
              'تابع التقدم وراجع خطتك',
            ])
          : fr([
              'Définir un premier objectif concret dans le domaine',
              'Choisir une compétence clé et la pratiquer',
              'Réaliser un mini-projet pour valider le niveau',
              'Explorer stages/certifications adaptées',
              'Ajuster ta roadmap selon tes résultats',
            ]),
    };
  }

  private buildGroupedCareers(
    value: any,
    allowedDomains: string[],
  ): Array<{ domain: string; careers: CareerInfo[] }> {
    const list = Array.isArray(value) ? value : [];
    const normalizedAllowed = allowedDomains
      .map((d) => this.normalizeDomainField(d))
      .filter(Boolean) as string[];

    const filtered = list.filter((item) => {
      const dn = this.normalizeDomainField(item?.domain);
      return dn && normalizedAllowed.some(
        (a) => a.toLowerCase() === dn.toLowerCase(),
      );
    });

    const groups: Record<string, CareerInfo[]> = {};

    for (const item of filtered) {
      const domain = this.normalizeDomainField(item?.domain);
      if (!domain) continue;
      const jobs = Array.isArray(item.jobs) ? item.jobs : [];

      for (const job of jobs) {
        if (!groups[domain]) groups[domain] = [];
        if (groups[domain].length < 6) {
          groups[domain].push({
            title: job?.title ?? job?.name ?? 'Metier',
            description: job?.description ?? '',
            demand: job?.demand ?? 'Moyenne',
            outlook: job?.future_outlook ?? '',
          });
        }
      }
    }

    return Object.entries(groups)
      .map(([domain, careers]) => ({ domain, careers }))
      .sort((a, b) => a.domain.localeCompare(b.domain));
  }

  private getFallbackCareers(domainField: string): CareerInfo[] {
    const normalized = domainField.trim().toLowerCase();
    const matches = (patterns: (string | RegExp)[]) =>
      patterns.some((p) =>
        typeof p === 'string'
          ? normalized.includes(p.toLowerCase())
          : p.test(domainField),
      );

    if (matches(['it', 'informatique', 'tech', 'dev', 'programmation', 'software'])) {
      return [
        { title: 'Developpeur Full Stack', description: 'Cree des applications web et mobiles completes', demand: 'Tres elevee', outlook: 'Excellent' },
        { title: 'Data Analyst', description: 'Analyse et visualise les donnees pour la decision', demand: 'Elevee', outlook: 'En croissance' },
        { title: 'DevOps Engineer', description: 'Automatise et optimise les infrastructures IT', demand: 'Tres elevee', outlook: 'Excellent' },
      ];
    }
    if (matches(['cyber', 'securite', 'security'])) {
      return [
        { title: 'Analyste Cybersecurite', description: 'Protege les systemes contre les menaces', demand: 'Tres elevee', outlook: 'Excellent' },
        { title: 'Pentester', description: 'Teste la securite des applications et reseaux', demand: 'Elevee', outlook: 'En croissance' },
        { title: 'Consultant Securite', description: 'Conseille les entreprises sur la securite IT', demand: 'Elevee', outlook: 'Stable' },
      ];
    }
    if (matches(['design', 'graphisme', 'ux', 'ui', 'art', 'graphique'])) {
      return [
        { title: 'Designer UX/UI', description: 'Concoit des interfaces utilisateur intuitives', demand: 'Elevee', outlook: 'En croissance' },
        { title: 'Designer Graphique', description: 'Cree des visuels pour branding et communication', demand: 'Moyenne', outlook: 'Stable' },
        { title: 'Designer Produit', description: 'Concoit l experience de produits numeriques', demand: 'Moyenne', outlook: 'En croissance' },
      ];
    }
    if (matches(['data', 'ia', 'ai', 'machine learning', 'big data'])) {
      return [
        { title: 'Data Scientist', description: 'Cree des modeles predictifs et analyse les donnees', demand: 'Tres elevee', outlook: 'Excellent' },
        { title: 'Ingenieur IA', description: 'Developpe des solutions d intelligence artificielle', demand: 'Tres elevee', outlook: 'Excellent' },
        { title: 'Analyste Donnees', description: 'Transforme les donnees en insights exploitables', demand: 'Elevee', outlook: 'En croissance' },
      ];
    }
    if (matches(['marketing', 'business', 'gestion', 'finance', 'commerce', 'economie'])) {
      return [
        { title: 'Chef Projet Marketing', description: 'Elabore et pilote la strategie marketing digitale', demand: 'Elevee', outlook: 'Stable' },
        { title: 'Analyste Financier', description: 'Analyse les performances et conseille les investissements', demand: 'Moyenne', outlook: 'Stable' },
        { title: 'Responsable Communication', description: 'Gere la strategie de communication et l image de marque', demand: 'Moyenne', outlook: 'Stable' },
      ];
    }
    if (matches(['sante', 'medical', 'medecine', 'pharmacie', 'infirmier', 'health'])) {
      return [
        { title: 'Medecin Generaliste', description: 'Diagnostique et traite les pathologies courantes', demand: 'Tres elevee', outlook: 'Stable' },
        { title: 'Pharmacien', description: 'Delivre des medicaments et conseille les patients', demand: 'Elevee', outlook: 'Stable' },
        { title: 'Infirmier Diplome', description: 'Prodigue les soins et assiste les medecins', demand: 'Tres elevee', outlook: 'Stable' },
      ];
    }
    if (matches(['engineering', 'genie', 'ingenieur', 'mecanique', 'electrique', 'civil', 'industriel'])) {
      return [
        { title: 'Ingenieur Mecanique', description: 'Concoit et optimise des systemes mecaniques', demand: 'Moyenne', outlook: 'Stable' },
        { title: 'Ingenieur Genie Civil', description: 'Supervise des projets de construction et d infrastructure', demand: 'Moyenne', outlook: 'Stable' },
        { title: 'Ingenieur Electrique', description: 'Concoit des systemes electriques et electroniques', demand: 'Elevee', outlook: 'En croissance' },
      ];
    }
    if (matches(['sport', 'coaching', 'fitness', 'sportif'])) {
      return [
        { title: 'Coach Sportif', description: 'Encadre et motive des athletes ou groupes fitness', demand: 'Moyenne', outlook: 'En croissance' },
        { title: 'Kinesitherapeute', description: 'Reeduque et rehabilite les patients par la kinesitherapie', demand: 'Elevee', outlook: 'Stable' },
        { title: 'Preparateur Physique', description: 'Optimise la condition physique des athletes', demand: 'Moyenne', outlook: 'En croissance' },
      ];
    }
    if (matches(['education', 'enseignement', 'professeur', 'formateur', 'enseignant'])) {
      return [
        { title: 'Enseignant', description: 'Dispense des cours et evalue les etudiants', demand: 'Moyenne', outlook: 'Stable' },
        { title: 'Formateur Professionnel', description: 'Forme aux competences professionnelles', demand: 'Moyenne', outlook: 'En croissance' },
        { title: 'Conseiller Pedagogique', description: 'Accompagne l innovation pedagogique', demand: 'Faible', outlook: 'Niche' },
      ];
    }
    if (matches(['droit', 'law', 'avocat', 'juridique', 'juriste'])) {
      return [
        { title: 'Avocat', description: 'Conseille et defend des clients en justice', demand: 'Moyenne', outlook: 'Stable' },
        { title: 'Notaire', description: 'Authentifie les actes et conseille juridiquement', demand: 'Moyenne', outlook: 'Stable' },
        { title: 'Juriste Entreprise', description: 'Conseille sur les aspects legaux de l entreprise', demand: 'Moyenne', outlook: 'Stable' },
      ];
    }
    if (matches(['science', 'biologie', 'chimie', 'physique', 'recherche', 'environnement'])) {
      return [
        { title: 'Chercheur Scientifique', description: 'Mene des recherches de pointe en laboratoire', demand: 'Faible', outlook: 'Limite' },
        { title: 'Biologiste Medical', description: 'Effectue des analyses biologiques en laboratoire', demand: 'Moyenne', outlook: 'Stable' },
        { title: 'Specialiste Environnement', description: 'Assure la conformite environnementale et la durabilite', demand: 'Moyenne', outlook: 'En croissance' },
      ];
    }
    if (matches(['langues', 'languages', 'lettres', 'traduction', 'linguistique'])) {
      return [
        { title: 'Traducteur Professionnel', description: 'Traduit des documents techniques et litteraires', demand: 'Moyenne', outlook: 'Stable' },
        { title: 'Interpret', description: 'Assure l interpretation en conferences et reunions', demand: 'Moyenne', outlook: 'Stable' },
        { title: 'Redacteur de Contenu', description: 'Cree du contenu multilingue pour le web', demand: 'Moyenne', outlook: 'En croissance' },
      ];
    }

    return [
      { title: 'Consultant', description: 'Conseille les entreprises sur des sujets strategiques', demand: 'Moyenne', outlook: 'Stable' },
      { title: 'Chef de Projet', description: 'Pilote des projets et coordonne les equipes', demand: 'Elevee', outlook: 'En croissance' },
      { title: 'Entrepreneur', description: 'Cree et developpe sa propre entreprise', demand: 'Variable', outlook: 'Variable' },
    ];
  }

  private categorizeSkills(skills: string[]): { technical: string[]; soft: string[] } {
    const softKeywords = [
      'communication', 'teamwork', 'leadership', 'problem solving', 'creativite',
      'gestion', 'organisation', 'adaptation', 'collaboration', 'empathie',
      'negociation', 'esprit equipe', 'resilience', 'initiative', 'autonomie',
      'rigueur', 'motivation', 'confiance', 'ecoute', 'patience', 'relation',
      'travail equipe', 'creativity', 'team', 'management', 'resolution',
      'critical thinking', 'time management', 'coordination', 'soft skill',
      'relationnel', 'adaptabilite', 'flexibilite', 'persuasion', 'lead',
      'coaching', 'mentoring', 'presentation', 'public speaking',
    ];

    const technical: string[] = [];
    const soft: string[] = [];

    for (const skill of skills) {
      const s = String(skill).toLowerCase().trim();
      if (softKeywords.some((k) => s.includes(k))) {
        soft.push(String(skill));
      } else {
        technical.push(String(skill));
      }
    }

    return { technical, soft };
  }

  private drawTagRow(
    commands: string[],
    startX: number,
    startY: number,
    tags: string[],
    bgColor: string,
    textColor: string,
    maxWidth: number,
  ): number {
    let x = startX;
    let y = startY;
    const tagH = 14;
    const gapX = 6;
    const gapY = 6;
    const padX = 6;

    for (const tag of tags.slice(0, 14)) {
      const text = this.clean(tag).slice(0, 22);
      const tw = Math.max(text.length * 4 + padX * 2, 22);

      if (x + tw > startX + maxWidth && x > startX) {
        x = startX;
        y -= tagH + gapY;
      }

      this.drawRect(commands, x, y - tagH + 2, tw, tagH - 2, bgColor);
      this.drawRect(commands, x, y - tagH + 2, tw, tagH - 2, bgColor);
      commands.push(`q ${this.color(textColor)} RG 0.5 w ${x} ${y - tagH + 2} ${tw} ${tagH - 2} re S Q`);
      this.drawText(commands, x + padX, y - 4, text, 7, textColor, 'F2');
      x += tw + gapX;
    }

    return y;
  }

  private buildRoadmapCards(
    recommendations: any,
    dominantDomains: any[],
    lang: 'fr' | 'ar',
  ): Array<{ domain: string; bullets: string[] }> {
    const allowedTop1 = this.getTopDominantDomains({ dominantDomains });
    const allowed = allowedTop1.length
      ? allowedTop1
      : this.getFallbackTopDomains({ dominantDomains });

    const groups = new Set<string>();
    const recList = Array.isArray(recommendations) ? recommendations : [];

    // Determine which domains exist in recommendations for allowed list
    const hasAnyAllowed = recList.some((r) =>
      allowed.some((a) => this.isSameDomain(r?.domain, a)),
    );

    const finalAllowed = hasAnyAllowed
      ? allowed
      : this.getFallbackTopDomains({ dominantDomains });

    for (const r of recList) {
      const dn = this.normalizeDomainField(r?.domain);
      if (!dn) continue;
      if (finalAllowed.some((a) => a.toLowerCase() === dn.toLowerCase())) {
        groups.add(dn);
      }
    }

    // Preserve dominant order
    const orderedDomains = finalAllowed
      .filter((d) => groups.has(d))
      .map((d) => this.normalizeDomainField(d) as string);

    return orderedDomains.slice(0, 2).map((domain) => {
      const roadmap = this.domainSpecificRoadmapBullets(domain, lang);
      return { domain, bullets: roadmap.bullets.slice(0, 5) };
    });
  }

  private createReportPdf(data: {
    createdAt: Date;
    student: any;
    summary: string;
    dominantDomains: any[];
    skills: string[];
    recommendations: any;
    interests?: any;
  }) {
    const page1: string[] = [];
    const page2: string[] = [];
    const date = data.createdAt.toISOString().slice(0, 10);
    const domains = data.dominantDomains.slice(0, 6);
    const maxScore = Math.max(
      ...domains.map((item) => Number(item.score) || 0),
      1,
    );
    const topDomain = domains[0]?.domain ?? 'Domaine a confirmer';

    this.drawRect(page1, 0, 742, 595, 100, '1F4FD8');
    this.drawRect(page1, 32, 766, 54, 42, 'FFFFFF');
    this.drawText(page1, 46, 790, 'SO', 18, '1F4FD8', 'F2');
    this.drawText(page1, 104, 796, 'ORIA', 24, 'FFFFFF', 'F2');
    this.drawText(
      page1,
      104,
      773,
      'Rapport intelligent d orientation universitaire',
      11,
      'DBEAFE',
    );
    this.drawText(page1, 438, 796, `Genere le ${date}`, 10, 'DBEAFE');

    this.drawCard(page1, 32, 630, 531, 82, 'EFF6FF', 'BFDBFE');
    this.drawText(page1, 54, 685, 'Profil etudiant', 14, '0F172A', 'F2');
    this.drawText(
      page1,
      54,
      664,
      `${data.student.name ?? 'Etudiant'} - Bac ${data.student.bacType ?? '-'}`,
      12,
      '1E293B',
      'F2',
    );
    this.drawText(
      page1,
      54,
      646,
      `Moyenne: ${data.student.bacAverage ?? '-'}   FG: ${data.student.FG ?? '-'}   Gouvernorat: ${data.student.gov ?? '-'}`,
      10,
      '475569',
    );
    this.drawText(
      page1,
      54,
      631,
      `Interets: ${this.clean(data.interests ?? '-')}`,
      10,
      '475569',
    );
    this.drawText(page1, 338, 685, 'Top recommandation', 11, '1D4ED8', 'F2');
    this.drawText(page1, 338, 664, this.clean(topDomain), 15, '0F172A', 'F2');
    this.drawText(
      page1,
      338,
      645,
      'Meilleure compatibilite selon le test',
      9,
      '64748B',
    );

    this.drawSectionTitle(page1, 32, 594, 'Synthese IA');
    let y = 570;
    for (const line of this.wrapText(
      data.summary || 'Aucune synthese disponible.',
      92,
    ).slice(0, 7)) {
      this.drawText(page1, 44, y, line, 10, '334155');
      y -= 15;
    }

    this.drawSectionTitle(page1, 32, 446, 'Scores par domaine');
    this.drawBarChart(page1, 52, 284, 210, 132, domains, maxScore);
    this.drawRadarChart(page1, 340, 350, 62, data.skills.slice(0, 6));

    this.drawSectionTitle(page1, 32, 242, 'Domaines compatibles');
    y = 212;
    domains.slice(0, 4).forEach((item, index) => {
      const x = index % 2 === 0 ? 32 : 303;
      if (index === 2) y -= 70;
      this.drawCard(
        page1,
        x,
        y,
        240,
        50,
        index === 0 ? 'ECFDF5' : 'F8FAFC',
        index === 0 ? '86EFAC' : 'E2E8F0',
      );
      this.drawText(
        page1,
        x + 14,
        y + 31,
        this.clean(item.domain ?? 'Domaine'),
        11,
        '0F172A',
        'F2',
      );
      this.drawText(
        page1,
        x + 14,
        y + 14,
        `Score ${item.score ?? 0} / Compatibilite estimee ${this.percent(item.score, maxScore)}%`,
        9,
        '64748B',
      );
    });

    this.drawFooter(page1, 1, date);

    this.drawRect(page2, 0, 782, 595, 60, '0F172A');
    this.drawText(
      page2,
      32,
      812,
      'Plan d action recommande',
      20,
      'FFFFFF',
      'F2',
    );
    this.drawText(
      page2,
      32,
      792,
      'Roadmap, competences et carrieres',
      10,
      'CBD5E1',
    );

    const roadmapCards = this.buildRoadmapCards(
      data.recommendations,
      data.dominantDomains,
      'fr',
    );
    const roadmapTitle = roadmapCards.length > 0
      ? roadmapCards[0].domain
      : 'Domaine principal';
    const bullets = roadmapCards.length > 0 ? roadmapCards[0].bullets.slice(0, 5) : [];

    const stepLabels = [
      'Bases & Fondamentaux',
      'Premiers Projets',
      'Outils & Methodes',
      'Approfondissement',
      'Professionnalisation',
    ];
    const stepColors = ['1D4ED8', '2563EB', '3B82F6', '60A5FA', '93C5FD'];

    /* ------------------------------------------------------------------ */
    /*  SPACING CONSTANTS                                                  */
    /*  All values in PDF points (1/72 inch).                              */
    /*  Larger Y = higher on page. Content flows top → bottom.            */
    /* ------------------------------------------------------------------ */
    const G = {
      SECT: 28,          // vertical gap between two sections
      LINE: 20,          // gap from section line to next element
      LABEL: 14,         // gap between content items
      CAT_TAG: 24,       // gap from category baseline to tag row startY
      TAG_CAT: 18,       // gap from tag row return Y to next category baseline
      STEP_H: 36,        // roadmap step card height
      STEP_GAP: 14,      // gap between roadmap steps
      STEP_TOTAL: 50,    // STEP_H + STEP_GAP
      CARD_H: 50,        // career card height
      CARD_GAP: 14,      // gap between career cards
      MARGIN_L: 44,      // left content margin
      MARGIN_R: 20,      // right margin padding for tags
      PAGE_BOTTOM: 60,   // minimum Y before footer
    };

    /* ================================================================== */
    /*  1. ROADMAP RECOMMANDE                                             */
    /* ================================================================== */
    let cursorY = 746;
    this.drawSectionTitle(page2, 32, cursorY, '1. Roadmap Recommande');

    // Domain label: 20px below section line (line at cursorY-10)
    cursorY -= 10 + G.LINE;
    this.drawText(page2, G.MARGIN_L, cursorY, `Domaine: ${this.clean(roadmapTitle)}`, 10, '1D4ED8', 'F2');

    // Timeline: 14px below domain label baseline
    cursorY -= G.LABEL;
    const timelineTop = cursorY;

    if (bullets.length > 0) {
      const lineBottom = timelineTop - (bullets.length - 1) * G.STEP_TOTAL + G.STEP_GAP;
      this.drawLine(page2, 40, timelineTop, 40, lineBottom, 'CBD5E1');
    }

    bullets.forEach((bullet, i) => {
      const sy = timelineTop - i * G.STEP_TOTAL;      // top of this step's card
      const cardBottom = sy - G.STEP_H + 4;            // bottom edge of card rect
      const cardTop = cardBottom + (G.STEP_H - 4);     // top edge of card rect
      const midY = sy - G.STEP_H / 2;                  // vertical center of step

      // Step number circle
      this.drawRect(page2, 36, midY - 6, 8, 8, stepColors[i]);
      this.drawText(page2, 38, midY + 2, String(i + 1), 6, 'FFFFFF', 'F2');

      // Card background + border
      this.drawCard(page2, 52, cardBottom, 507, G.STEP_H - 4, 'F8FAFC', 'E2E8F0');
      // Left accent bar
      this.drawRect(page2, 52, cardBottom, 3, G.STEP_H - 4, stepColors[i]);

      // Step title — near top of card
      this.drawText(page2, 62, cardTop - 8, stepLabels[i], 9, '1E40AF', 'F2');
      // Step description — below title
      this.drawText(page2, 62, cardBottom + 10, this.clean(bullet).replace(/^[•\s]+/, '').slice(0, 70), 7, '475569');
    });

    // Cursor now points to below the last step
    cursorY = timelineTop - bullets.length * G.STEP_TOTAL;

    /* ================================================================== */
    /*  2. COMPETENCES A DEVELOPPER                                        */
    /* ================================================================== */
    cursorY -= G.SECT;
    this.drawSectionTitle(page2, 32, cursorY, '2. Competences a Developper');

    const { technical, soft } = this.categorizeSkills(data.skills);

    // Content starts below section line
    cursorY -= 10 + G.LINE;

    if (technical.length > 0) {
      this.drawText(page2, G.MARGIN_L, cursorY, 'Competences Techniques', 9, '1D4ED8', 'F2');
      cursorY -= G.CAT_TAG;
      cursorY = this.drawTagRow(page2, G.MARGIN_L, cursorY, technical, 'DBEAFE', '1E40AF', 531 - G.MARGIN_R);
      cursorY -= G.TAG_CAT;
    }

    if (soft.length > 0) {
      this.drawText(page2, G.MARGIN_L, cursorY, 'Soft Skills', 9, '059669', 'F2');
      cursorY -= G.CAT_TAG;
      cursorY = this.drawTagRow(page2, G.MARGIN_L, cursorY, soft, 'D1FAE5', '065F46', 531 - G.MARGIN_R);
      cursorY -= G.TAG_CAT;
    }

    if (technical.length === 0 && soft.length === 0) {
      this.drawText(page2, G.MARGIN_L, cursorY, 'Aucune competence definie pour le moment.', 9, '94A3B8');
      cursorY -= G.LABEL;
    }

    /* ================================================================== */
    /*  3. CARRIERES & METIERS                                             */
    /* ================================================================== */
    cursorY -= G.SECT;
    this.drawSectionTitle(page2, 32, cursorY, '3. Carrieres & Metiers');

    const topDomains = this.getFallbackTopDomains({
      dominantDomains: data.dominantDomains,
    });
    let careersGrouped = this.buildGroupedCareers(
      data.recommendations,
      topDomains,
    );

    if (careersGrouped.length === 0 || careersGrouped.every((g) => g.careers.length === 0)) {
      careersGrouped = topDomains.map((d) => ({
        domain: d,
        careers: this.getFallbackCareers(d),
      }));
    }

    const careersList = careersGrouped.flatMap((g) => g.careers).slice(0, 3);

    // Content starts below section line
    cursorY -= 10 + G.LINE;

    careersList.forEach((career, i) => {
      const cardH = G.CARD_H;
      const cardBottom = cursorY - i * (cardH + G.CARD_GAP);
      const cardTop = cardBottom + cardH;

      if (cardBottom < G.PAGE_BOTTOM) return;

      const fillColor = i % 2 === 0 ? 'F8FAFC' : 'EFF6FF';
      const accentColor = i === 0 ? '1D4ED8' : i === 1 ? '3B82F6' : '60A5FA';

      this.drawCard(page2, G.MARGIN_L, cardBottom, 507, cardH, fillColor, 'E2E8F0');
      this.drawRect(page2, G.MARGIN_L, cardBottom, 3, cardH, accentColor);

      // Title — near top-left of card (10pt bold)
      this.drawText(page2, G.MARGIN_L + 12, cardTop - 10, this.clean(career.title).slice(0, 30), 10, '0F172A', 'F2');

      // Description — bottom half of card (8pt)
      this.drawText(page2, G.MARGIN_L + 12, cardBottom + 10, this.clean(career.description).slice(0, 72), 8, '475569');

      // Badge colors
      const isHighDemand = /haute|high|elevee|tres/i.test(career.demand);
      const isTres = career.demand.toLowerCase().includes('tres');
      const demandBg = isHighDemand ? (isTres ? 'DCFCE7' : 'FEF9C3') : 'FEE2E2';
      const demandFg = demandBg === 'DCFCE7' ? '166534' : demandBg === 'FEF9C3' ? '854D0E' : '991B1B';
      const outlookGood = /excellent|fort|growing|tres/i.test(career.outlook);
      const outlookBg = outlookGood ? 'DCFCE7' : 'FEF9C3';
      const outlookFg = outlookBg === 'DCFCE7' ? '166534' : '854D0E';

      // Both badges sit side-by-side on the same row as the title, top-right
      const badgeW = 56;
      const badgeH = 12;
      const badgeTextY = cardTop - 24;        // 6pt text baseline (4px below title bottom)
      const badgeRectY = cardTop - 28;        // rect bottom (12px high → top at cardTop-16)
      const gapBadge = 5;

      const outlookX = 490 - badgeW;           // right-aligned
      const demandX = outlookX - gapBadge - badgeW;

      this.drawRect(page2, demandX, badgeRectY, badgeW, badgeH, demandBg);
      this.drawText(page2, demandX + 3, badgeTextY, this.clean(career.demand).slice(0, 8), 6, demandFg, 'F2');

      this.drawRect(page2, outlookX, badgeRectY, badgeW, badgeH, outlookBg);
      this.drawText(page2, outlookX + 3, badgeTextY, this.clean(career.outlook).slice(0, 8), 6, outlookFg, 'F2');
    });

    if (careersList.length === 0) {
      this.drawText(page2, G.MARGIN_L, cursorY, 'Aucune carriere disponible pour ton profil.', 10, '94A3B8');
    }

    this.drawFooter(page2, 2, date);
    return this.buildPdf([page1.join('\n'), page2.join('\n')]);
  }

  private drawSectionTitle(
    commands: string[],
    x: number,
    y: number,
    text: string,
  ) {
    this.drawText(commands, x, y, text, 15, '0F172A', 'F2');
    this.drawLine(commands, x, y - 10, x + 531, y - 10, 'E2E8F0');
  }

  private drawCard(
    commands: string[],
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string,
    stroke: string,
  ) {
    this.drawRect(commands, x, y, w, h, fill);
    commands.push(`q ${this.color(stroke)} RG 1 w ${x} ${y} ${w} ${h} re S Q`);
  }

  private drawBarChart(
    commands: string[],
    x: number,
    y: number,
    w: number,
    h: number,
    domains: any[],
    maxScore: number,
  ) {
    this.drawCard(commands, x - 12, y - 28, w + 36, h + 58, 'FFFFFF', 'E2E8F0');
    domains.forEach((item, index) => {
      const barH = Math.max(
        8,
        ((Number(item.score) || 0) / maxScore) * (h - 28),
      );
      const barW = 22;
      const barX = x + index * 34;
      this.drawRect(
        commands,
        barX,
        y,
        barW,
        barH,
        index === 0 ? '2563EB' : '38BDF8',
      );
      this.drawText(
        commands,
        barX - 2,
        y - 14,
        String(item.score ?? 0),
        7,
        '64748B',
      );
      this.drawText(
        commands,
        barX - 6,
        y - 26,
        this.clean(item.domain ?? '').slice(0, 8),
        6,
        '64748B',
      );
    });
  }

  private drawRadarChart(
    commands: string[],
    cx: number,
    cy: number,
    r: number,
    skills: string[],
  ) {
    const labels = skills.length
      ? skills
      : ['Interets', 'Logique', 'Analyse', 'Creation', 'Projet'];
    this.drawCard(commands, cx - 96, cy - 94, 192, 172, 'FFFFFF', 'E2E8F0');
    this.drawText(
      commands,
      cx - 74,
      cy + 58,
      'Radar competences/interets',
      9,
      '334155',
      'F2',
    );
    const points = labels.slice(0, 6).map((_, index, arr) => {
      const angle = -Math.PI / 2 + (index * 2 * Math.PI) / arr.length;
      const value = 0.54 + index * 0.06;
      return [
        cx + Math.cos(angle) * r * value,
        cy + Math.sin(angle) * r * value,
      ];
    });
    labels.slice(0, 6).forEach((label, index, arr) => {
      const angle = -Math.PI / 2 + (index * 2 * Math.PI) / arr.length;
      this.drawLine(
        commands,
        cx,
        cy,
        cx + Math.cos(angle) * r,
        cy + Math.sin(angle) * r,
        'CBD5E1',
      );
      this.drawText(
        commands,
        cx + Math.cos(angle) * (r + 10) - 18,
        cy + Math.sin(angle) * (r + 10),
        this.clean(label).slice(0, 10),
        6,
        '64748B',
      );
    });
    const path = points
      .map(
        (p, index) =>
          `${p[0].toFixed(1)} ${p[1].toFixed(1)} ${index === 0 ? 'm' : 'l'}`,
      )
      .join(' ');
    commands.push(`q ${this.color('2563EB')} rg ${path} h f Q`);
    commands.push(`q ${this.color('1D4ED8')} RG 1.5 w ${path} h S Q`);
  }

  private drawFooter(commands: string[], page: number, date: string) {
    this.drawLine(commands, 32, 50, 563, 50, 'E2E8F0');
    this.drawText(
      commands,
      32,
      32,
      'ORIA - rapport confidentiel etudiant',
      8,
      '64748B',
    );
    this.drawText(commands, 468, 32, `Page ${page} - ${date}`, 8, '64748B');
  }

  private drawRect(
    commands: string[],
    x: number,
    y: number,
    w: number,
    h: number,
    hex: string,
  ) {
    commands.push(`q ${this.color(hex)} rg ${x} ${y} ${w} ${h} re f Q`);
  }

  private drawLine(
    commands: string[],
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    hex: string,
  ) {
    commands.push(
      `q ${this.color(hex)} RG 1 w ${x1} ${y1} m ${x2} ${y2} l S Q`,
    );
  }

  private drawText(
    commands: string[],
    x: number,
    y: number,
    text: string,
    size = 10,
    hex = '0F172A',
    font = 'F1',
  ) {
    commands.push(
      `BT /${font} ${size} Tf ${this.color(hex)} rg ${x} ${y} Td (${this.escapePdf(this.clean(text))}) Tj ET`,
    );
  }

  private buildPdf(pageStreams: string[]) {
    const pageCount = pageStreams.length;
    const font1Id = 3 + pageCount;
    const font2Id = 4 + pageCount;
    const contentStartId = 5 + pageCount;
    const objects = [
      '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
      `2 0 obj << /Type /Pages /Kids [${Array.from({ length: pageCount }, (_, i) => `${3 + i} 0 R`).join(' ')}] /Count ${pageCount} >> endobj`,
    ];

    pageStreams.forEach((_, index) => {
      objects.push(
        `${3 + index} 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${font1Id} 0 R /F2 ${font2Id} 0 R >> >> /Contents ${contentStartId + index} 0 R >> endobj`,
      );
    });
    objects.push(
      `${font1Id} 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj`,
    );
    objects.push(
      `${font2Id} 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj`,
    );
    pageStreams.forEach((stream, index) => {
      objects.push(
        `${contentStartId + index} 0 obj << /Length ${Buffer.byteLength(stream)} >> stream\n${stream}\nendstream endobj`,
      );
    });

    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    for (const object of objects) {
      offsets.push(Buffer.byteLength(pdf));
      pdf += `${object}\n`;
    }
    const xref = Buffer.byteLength(pdf);
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i < offsets.length; i += 1) {
      pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return Buffer.from(pdf);
  }

  private wrapText(text: string, maxLength: number) {
    const words = this.clean(text).split(/\s+/);
    const lines: string[] = [];
    let line = '';
    for (const word of words) {
      if (`${line} ${word}`.trim().length > maxLength) {
        lines.push(line);
        line = word;
      } else {
        line = `${line} ${word}`.trim();
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  private percent(score: any, maxScore: number) {
    return Math.min(100, Math.round(((Number(score) || 0) / maxScore) * 100));
  }

  private clean(value: any) {
    return String(value ?? '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\x20-\x7E]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private escapePdf(value: string) {
    return value
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');
  }

  private color(hex: string) {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    return `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)}`;
  }
}
