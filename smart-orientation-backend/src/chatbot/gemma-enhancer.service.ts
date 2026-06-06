import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';

type EnhancementProfile = {
  bacType?: string;
  score?: number;
  bacAverage?: number;
  FG?: number;
  interest?: string;
  language?: 'fr' | 'ar';
};

// ============================================================
// 🚀 SIMPLE IN-MEMORY CACHE for Gemma enhancement responses
// Prevents regenerating identical rewrites repeatedly.
// LRU-like: keeps last 64 entries, evicts oldest when full.
// ============================================================
class EnhancementCache {
  private cache = new Map<string, { result: string; timestamp: number }>();
  private readonly maxSize = 64;

  get(key: string): string | undefined {
    const entry = this.cache.get(key);
    if (!entry) return undefined;
    entry.timestamp = Date.now();
    return entry.result;
  }

  set(key: string, result: string): void {
    if (this.cache.size >= this.maxSize) {
      let oldestKey: string | undefined;
      let oldestTs = Infinity;
      for (const [k, v] of this.cache) {
        if (v.timestamp < oldestTs) {
          oldestTs = v.timestamp;
          oldestKey = k;
        }
      }
      if (oldestKey) this.cache.delete(oldestKey);
    }
    this.cache.set(key, { result, timestamp: Date.now() });
  }

  clear(): void {
    this.cache.clear();
  }
}

// ============================================================
// 🔒 REQUEST DEDUPLICATION
// Prevents duplicate Ollama generate calls for same input text
// within a short time window (2 seconds).
// Also guards against React StrictMode double-rendering.
// ============================================================
class DedupGuard {
  private inflight = new Map<string, Promise<string | undefined>>();

  dedup<T>(key: string, fn: () => Promise<T>, ttlMs = 2000): Promise<T> {
    const existing = this.inflight.get(key) as Promise<T> | undefined;
    if (existing) return existing;
    const promise = fn().finally(() => {
      setTimeout(() => {
        if (this.inflight.get(key) === promise) this.inflight.delete(key);
      }, ttlMs);
    });
    this.inflight.set(key, promise as Promise<string | undefined>);
    return promise;
  }
}

@Injectable()
export class GemmaEnhancerService {
  private readonly logger = new Logger(GemmaEnhancerService.name);
  private readonly ollamaBase = (
    process.env.OLLAMA_URL || 'http://127.0.0.1:11434'
  ).replace(/\/$/, '');
  private readonly generateUrl = `${this.ollamaBase}/api/generate`;
  private readonly tagsUrl = `${this.ollamaBase}/api/tags`;

  // ⚡ LIGHT ENHANCER MODEL (gemma2:2b by default — fast & small)
  private readonly enhancerModel =
    process.env.GEMMA_ENHANCER_MODEL || process.env.OLLAMA_MODEL || 'gemma2:2b';

  // 🏋️ HEAVY MODEL for optional advanced tasks
  private readonly heavyModel =
    process.env.GEMMA_HEAVY_MODEL || this.enhancerModel;

  // 🚫 SKIP enhancement for long deterministic responses — return directly
  private readonly skipLongResponseThreshold = 250;

  // ⏱️ Timeout — increased for CPU-only inference
  private readonly requestTimeoutMs = Math.max(
    10000,
    parseInt(process.env.GEMMA_REQUEST_TIMEOUT_MS || '30000', 10) || 30000,
  );

  private readonly pingTimeoutMs = Math.min(
    3000,
    Math.max(
      500,
      parseInt(process.env.GEMMA_PING_TIMEOUT_MS || '1500', 10) || 1500,
    ),
  );

  private readonly enhancementEnabled =
    process.env.GEMMA_ENHANCE_ENABLED !== 'false' &&
    process.env.GEMMA_ENHANCEMENT_ENABLED !== 'false';

  // 🗃️ Response cache
  private readonly cache = new EnhancementCache();

  // 🔒 Dedup guard
  private readonly dedupGuard = new DedupGuard();

  // ============================================================
  // VALIDATION
  // ============================================================

  private isInvalidEnhancedResponse(
    enhanced: string,
    originalSegment: string,
  ): boolean {
    const text = (enhanced ?? '').trim();
    if (!text) return true;

    const originalTrimmed = (originalSegment ?? '').trim();
    const minLen = Math.max(
      8,
      Math.min(40, Math.floor(originalTrimmed.length * 0.25)),
    );
    if (text.length < minLen) return true;

    // Reject if longer than 3x original (model rambling)
    if (text.length > originalTrimmed.length * 3) return true;

    const lowered = text.toLowerCase();

    const forbiddenPhrases = [
      "here's a breakdown",
      'here is a breakdown',
      'let me explain',
      "let's break it down",
      'here are a few ways',
      'here are some ways',
      'ways to rewrite',
      'rewrite the sentence',
      'rewrite this',
      'keeping the meaning similar',
      'keeping the meaning natural',
      'maintaining a short',
      'in natural tunisian arabic',
      'tunisian arabic/french',
      'tunisian arabic or french',
      'while keeping the meaning',
      'paraphrase the following',
      'you could say',
      'for example',
      "here's the rewritten",
      'here is the rewritten',
      'original text',
      'original:',
      'rewrite:',
    ];

    for (const phrase of forbiddenPhrases) {
      if (lowered.includes(phrase)) return true;
    }

    // Reject if it starts with common meta labels
    if (/^(here|this is|here is|here's)\b/i.test(text)) return true;
    if (/^\s{0,3}#{1,6}\s+\S/m.test(text)) return true;
    if ((text.match(/\n\s*[-=]{3,}\s*\n/g) || []).length >= 1) return true;

    // Reject if output contains the prompt instructions (model leaked them)
    if (lowered.includes('tunisian arabic') && lowered.includes('french')) return true;

    return false;
  }

  // ============================================================
  // GENERATION SIZE — increased for meaningful rewrites
  // ============================================================

  private numPredictForSegment(segmentLen: number): number {
    // Small budget for CPU inference — prevents timeouts
    if (segmentLen < 30) return 40;
    return Math.min(80, Math.max(30, Math.floor(segmentLen * 0.25)));
  }

  // ============================================================
  // OLLAMA PING (KEEP WARM)
  // ============================================================

  private async ollamaReachable(): Promise<boolean> {
    try {
      await axios.get(this.tagsUrl, { timeout: this.pingTimeoutMs });
      return true;
    } catch {
      return false;
    }
  }

  // ============================================================
  // SHORTENED PROMPT
  // ============================================================

  private async runGenerate(segment: string): Promise<string | undefined> {
    // Clear, direct prompt that prevents meta-commentary
    const prompt = `Rewrite the following text in natural Tunisian Arabic mixed with French. Keep the exact same meaning. Be concise and natural. Output ONLY the rewritten text — no explanations, no prefixes, no labels.

Original: "${segment}"
Rewrite:`;

    return this.callOllama(this.enhancerModel, prompt, this.numPredictForSegment(segment.length));
  }

  // ============================================================
  // CENTRALIZED OLLAMA CALL (with dedup & cache)
  // ============================================================

  private async callOllama(
    model: string,
    prompt: string,
    numPredict: number,
  ): Promise<string | undefined> {
    const cacheKey = `${model}:${prompt}:${numPredict}`;

    // Check cache first
    const cached = this.cache.get(cacheKey);
    if (cached) {
      this.logger.debug('Gemma: cache hit');
      return cached;
    }

    // Deduplicate in-flight requests
    return this.dedupGuard.dedup(cacheKey, async () => {
      try {
        const response = await axios.post(
          this.generateUrl,
          {
            model,
            prompt,
            stream: false,
            keep_alive: '10m',
            options: {
              num_predict: numPredict,
              temperature: 0.1, // Low temperature for deterministic rewrites
              num_ctx: 1024,    // Larger context for better understanding
              repeat_penalty: 1.1, // Discourage repetition
              top_k: 30,
            },
          },
          { timeout: this.requestTimeoutMs },
        );

        const result = response.data?.response?.trim();

        // Store in cache if valid
        if (result && result.length > 0) {
          this.cache.set(cacheKey, result);
        }

        return result;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        this.logger.warn(`Gemma: Ollama call failed: ${message}`);
        return undefined;
      }
    });
  }

  // ============================================================
  // SUPPLEMENT GENERATION (also uses light model, short prompts)
  // ============================================================

  private async runPrompt(
    prompt: string,
    numPredict = 40,
  ): Promise<string | undefined> {
    return this.callOllama(this.enhancerModel, prompt, numPredict);
  }

  // ============================================================
  // DETERMINISTIC SKIP CONDITIONS
  // ============================================================

  /**
   * Gemma must not rewrite RAG lists, comparisons, or error lines — it corrupts layout and facts.
   */
  private isStructuredDeterministicReply(s: string): boolean {
    return (
      /❌/.test(s) ||
      /🛡️|⚖️/.test(s) ||
      /💼\s*\*\*/.test(s) ||
      /✅\s*\*\*Compatibilit/i.test(s) ||
      /\*\*[12]️⃣/.test(s) ||
      /\n---\n/.test(s) ||
      // Only skip if contains structured table-like data with emoji list patterns
      (/(?:Dernier|Compatibilit|programme\(s\)|Perspectives|Demande|Ch[oô]mage|سكور|مقارنة|برنامج)/.test(s) &&
        /\n\s*[📊📈📉✅⚠️]/.test(s))
    );
  }

  /**
   * Skip enhancement for long responses (> 250 chars) — return deterministic directly.
   */
  private isLongResponse(text: string): boolean {
    return text.length > this.skipLongResponseThreshold;
  }

  isOpenQuestion(message?: string): boolean {
    const normalized = (message || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    if (!normalized.trim()) return false;

    const openPatterns = [
      /\b(conseil|conseille|avis|aide|help|motivation|rassure|peur|n5af|khayef|chomage|future|avenir|opportunite|opportunites)\b/,
      /\b(comparer|compare|comparaison|difference|meilleur|khir|wala|ou bien| vs )\b/,
      /\b(nheb|na7eb|je veux|je prefere|prefere).*\b(remote|freelance|future|avenir|domaine)\b/,
      /\b(informatique|gestion|business|langues|lettres|droit|sport|medecine)\b.*\b(wala|ou|vs)\b/,
    ];

    const deterministicPatterns = [
      /\b(score|moyenne|note|eligib|admission|chance|chances|compatible|compatibilite|calcul|calcule|roadmap|parcours|etapes|skills|competences|salaire|programmes?|filieres?|metiers?|jobs?)\b/,
    ];

    const isOpen = openPatterns.some((pattern) => pattern.test(normalized));
    const isDeterministicOnly =
      deterministicPatterns.some((pattern) => pattern.test(normalized)) &&
      !/\b(conseil|avis|future|avenir|peur|n5af|chomage|comparer|compare|wala|ou bien|motivation)\b/.test(
        normalized,
      );

    return isOpen && !isDeterministicOnly;
  }

  private normalize(message?: string): string {
    return (message || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  private isComparisonQuestion(message?: string): boolean {
    const normalized = this.normalize(message);
    return /\b(comparer|compare|comparaison|difference|different|versus| vs |wala|ou bien| ou |khir|meilleur entre)\b/.test(
      normalized,
    );
  }

  private isExplanationQuestion(message?: string): boolean {
    const normalized = this.normalize(message);
    return /\b(pourquoi|why|3lech|alech|alach|علاش|علاه|reason|explique|explain)\b/.test(
      normalized,
    );
  }

  private hasEmotionalSignal(message?: string): boolean {
    const normalized = this.normalize(message);
    return /\b(n5af|nkhaf|peur|khayef|stress|stresse|daye3|daya3|perdu|confus|ma3rftech|ma na3rafch|motivation|motivi|excite|farhan|rtaht|mbambi|chomage)\b/.test(
      normalized,
    );
  }

  private isRoadmapOrHardCalculation(message?: string): boolean {
    const normalized = this.normalize(message);
    return /\b(roadmap|parcours|etapes|calcul|calcule|eligib|admission|compatible|compatibilite)\b/.test(
      normalized,
    );
  }

  private looksLikeRecommendation(text: string): boolean {
    return /Dernier score|Compatibilit|programme\(s\)|Aucun programme|Perspectives|Demande|Ch[oô]mage|آخر score|التوافق/i.test(
      text,
    );
  }

  private profileLine(profile?: EnhancementProfile): string {
    if (!profile) return 'Profile: unknown';
    return (
      [
        profile.bacType ? `bac=${profile.bacType}` : undefined,
        typeof profile.score === 'number'
          ? `score=${profile.score}`
          : undefined,
        typeof profile.FG === 'number' ? `FG=${profile.FG}` : undefined,
        profile.interest ? `interest=${profile.interest}` : undefined,
      ]
        .filter(Boolean)
        .join(', ') || 'Profile: unknown'
    );
  }

  private inferSoftSignals(message?: string): string {
    const normalized = this.normalize(message);
    const signals = [
      /\b(remote|teletravail|distance|online|men dar|mil dar)\b/.test(normalized)
        ? 'remote'
        : undefined,
      /\b(freelance|independant|startup|projet prive|wahdi)\b/.test(normalized)
        ? 'freelance/entrepreneurship'
        : undefined,
      /\b(creative|creatif|creation|design|art|contenu|ecriture)\b/.test(normalized)
        ? 'creative'
        : undefined,
      /\b(analyse|analytical|logique|data|math|problem)\b/.test(normalized)
        ? 'analytical'
        : undefined,
      /\b(stable|stabilite|securite|chomage|n5af|peur)\b/.test(normalized)
        ? 'stability'
        : undefined,
      /\b(communication|journalisme|parler|public|client|social)\b/.test(normalized)
        ? 'communication'
        : undefined,
    ].filter(Boolean);

    return signals.length ? signals.join(', ') : 'none';
  }

  private buildSupplementPrompt(
    kind: 'comparison' | 'explanation' | 'emotion' | 'summary',
    original: string,
    userMessage?: string,
    profile?: EnhancementProfile,
  ): string {
    const context = original.slice(0, 1400);
    const profileText = this.profileLine(profile);
    const signals = this.inferSoftSignals(userMessage);

    if (kind === 'comparison') {
      return `Write a very short comparison note in Tunisian Arabic/French.
Do NOT invent scores, programs, or eligibility.
Cover pros/cons and fit. Max 50 words.
Output ONLY the note — no labels, no prefixes.

User: ${userMessage || ''}
${profileText}
Answer:
${context}`;
    }

    if (kind === 'explanation') {
      return `Explain briefly why this fits in Tunisian Arabic/French.
Do NOT invent scores or programs. Max 50 words.
Output ONLY the explanation — no labels.

User: ${userMessage || ''}
${profileText}
Recommendation:
${context}`;
    }

    if (kind === 'emotion') {
      return `Write a short supportive note in Tunisian Arabic/French.
Be realistic and motivating. Max 40 words.
Output ONLY the note — no labels.

User: ${userMessage || ''}
${profileText}
Answer:
${context}`;
    }

    return `Write a short personalized summary in Tunisian Arabic/French.
Max 40 words. Output ONLY the summary — no labels.

User: ${userMessage || ''}
${profileText}
Recommendation:
${context}`;
  }

  private async generateSupplement(
    original: string,
    userMessage?: string,
    profile?: EnhancementProfile,
  ): Promise<string | undefined> {
    if (original.length > 1400) return undefined;
    if (this.isRoadmapOrHardCalculation(userMessage)) return undefined;
    // Skip supplement for simple greetings
    if (/^(salut|bonjour|hello|hi|hey|سلام|صباح|مساء)/i.test((userMessage || '').trim())) return undefined;

    let kind: 'comparison' | 'explanation' | 'emotion' | 'summary' | undefined;
    if (this.isComparisonQuestion(userMessage)) kind = 'comparison';
    else if (this.isExplanationQuestion(userMessage)) kind = 'explanation';
    else if (this.hasEmotionalSignal(userMessage)) kind = 'emotion';
    else if (this.looksLikeRecommendation(original)) kind = 'summary';

    if (!kind) return undefined;

    const prompt = this.buildSupplementPrompt(kind, original, userMessage, profile);
    const supplement = await this.runPrompt(prompt, 60);
    const cleaned = supplement?.trim();

    if (!cleaned || cleaned.length < 12) return undefined;
    if (cleaned.length > 400) return undefined;
    if (/programme invent|score invent/i.test(cleaned)) return undefined;
    // Reject English meta-text (supplements should be in Tunisian Arabic/French)
    if (/^(here|this is|here is|rewrite|output only|do not|don't|make sure|based on|according to|in summary|i think|personalized)/i.test(cleaned)) return undefined;
    // Reject if mostly English (contains common English words not expected in Tunisian/French)
    if (/\b(here|summary|based|information|provided|background|strong|math|your|you have|this is)\b/i.test(cleaned) && !/[éèêàâùûôîëïç]/i.test(cleaned)) return undefined;

    const title =
      kind === 'comparison'
        ? '💡 Comparaison AI'
        : kind === 'explanation'
          ? '💡 Pourquoi'
          : kind === 'emotion'
            ? '💡 Note'
            : '💡 Résumé personnalisé';

    return `${title}\n${cleaned}`;
  }

  // ============================================================
  // 🎯 MAIN ENHANCE METHOD — heavily optimized
  // ============================================================

  async enhanceResponse(
    text: string,
    userMessage?: string,
    profile?: EnhancementProfile,
  ): Promise<string> {
    const original = text?.trim();
    if (!original) return text;

    if (!this.enhancementEnabled) {
      return text;
    }

    // 🚫 Skip if response is long (> 250 chars) — return deterministic directly
    // This is critical for speed: most RAG/list/results are long
    if (this.isLongResponse(original)) {
      this.logger.log(`Gemma: skipped (response length ${original.length} > ${this.skipLongResponseThreshold})`);
      return text;
    }

    if (!(await this.ollamaReachable())) {
      this.logger.log(`Gemma: skipped (Ollama not reachable at ${this.ollamaBase})`);
      return text;
    }

    // 🚫 Skip structured deterministic replies (score tables, lists, comparisons)
    if (this.isStructuredDeterministicReply(original)) {
      this.logger.log('Gemma: skipped (structured deterministic reply)');
      return text;
    }

    // ✅ Only enhance short responses that are open questions
    if (
      this.isOpenQuestion(userMessage) &&
      original.length <= 250 &&
      !this.isStructuredDeterministicReply(original)
    ) {
      if (!original) return text;

      try {
        const cacheKey = `rewrite:${original}`;
        const cached = this.cache.get(cacheKey);
        if (cached) {
          this.logger.log('Gemma: cache hit (rewrite)');
          return cached;
        }

        const enhanced = await this.runGenerate(original);
        if (!enhanced || this.isInvalidEnhancedResponse(enhanced, original)) {
          this.logger.debug('Gemma: model output empty or rejected validation, plain reply');
          return text;
        }

        this.cache.set(cacheKey, enhanced);
        this.logger.log(`Gemma: reply polished (${original.length} chars)`);
        return enhanced;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        this.logger.warn(`Gemma enhancement failed: ${message}`);
        return text;
      }
    }

    // For structured/non-open responses, try a short supplement
    try {
      const cacheKey = `supplement:${original}:${userMessage || ''}`;
      const cached = this.cache.get(cacheKey);
      if (cached) return `${text}\n\n${cached}`;

      const supplement = await this.generateSupplement(original, userMessage, profile);
      if (supplement) {
        this.cache.set(cacheKey, supplement);
        return `${text}\n\n${supplement}`;
      }
      return text;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Gemma supplement failed: ${message}`);
      return text;
    }
  }
}