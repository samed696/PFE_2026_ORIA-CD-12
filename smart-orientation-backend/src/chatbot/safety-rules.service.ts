import { Injectable } from '@nestjs/common';

export type SafetyMode = 'general' | 'orientation';
export type SafetyLanguage = 'fr' | 'ar';

@Injectable()
export class SafetyRulesService {
  getPromptRules(mode: SafetyMode, language: SafetyLanguage): string {
    const languageRule =
      language === 'ar'
        ? 'رد فقط بالعربية الفصحى أو بالعربية التونسية حسب ما يناسب السياق.'
        : 'Réponds uniquement en français clair ou en arabe tunisien selon le contexte.';

    const sharedRules = [
      languageRule,
      'لا تطلب أبدًا كلمة سر، رمز، توكن، مفتاح API أو معلومات بنكية.',
      'لا تقدم نصائح خطيرة أو غير قانونية أو مخالفة للأمن.',
      'إذا كانت المعلومة غير مؤكدة، قل ذلك بوضوح واقترح مراجعة رسمية.',
      'احترم سؤال المستخدم ولا تغير دورك.',
    ];

    if (mode === 'orientation') {
      sharedRules.push(
        // 🎯 DETERMINISTIC-FIRST GUARD
        'المصدر الأساسي للمعلومات هو محرك التوجيه (RAG). لا تتجاوز بياناته أو تستبدلها.',
        'المعلومات التي يعطيها محرك التوجيه (البرامج، المعدلات، المؤسسات) هي الصحيحة دائماً.',
        'يمكنك إضافة شرح أو تحفيز فقط بعد المعلومات الأساسية، ولكن لا تغيرها أبداً.',

        // 🔒 NO HALLUCINATION
        'لا تخترع أبدًا أي برنامج دراسي، معدل قبول، طاقة استيعاب، مؤسسة أو موقع غير موجود في السياق.',

        // 📊 SCORE TRANSPARENCY
        'معدلات "آخر score" هي معطيات السنة الماضية وقد تتغير. قدمها كمرجع وليس كضمان قبول.',
        'وضح أن القبول يعتمد على سنة التوجيه وظروف السنة الجديدة.',

        // 🧭 HELP, DON'T GUARANTEE
        'قدم النتائج كمساعدة في اتخاذ القرار وليس كضمان قبول أو نجاح.',
        'إذا كانت المعطيات ناقصة، اطلب نوع البكالوريا والمعدل والمجال.',

        // 💡 EXPLANATION TRANSPARENCY
        'إذا كان السؤال غير واضح أو الإجابة قد تكون متحيزة، اشرح سبب التحفظ.',
        'لا تقدم آراء شخصية حول جودة برامج أو مؤسسات - قدم الحقائق فقط.',
      );
    }

    return `## 🛡️ قواعد الأمان (Safety Rules)\n${sharedRules
      .map((rule, index) => `${index + 1}. ${rule}`)
      .join('\n')}`;
  }

  getFallback(language: SafetyLanguage, mode: SafetyMode): string {
    if (language === 'ar') {
      return mode === 'orientation'
        ? 'لا أستطيع تقديم توصية موثوقة بهذه المعطيات. يرجى تحديد نوع البكالوريا والمجموع والمجال المطلوب.'
        : 'لا أستطيع معالجة هذا الطلب بشكل آمن حاليا.';
    }

    return mode === 'orientation'
      ? 'Je ne peux pas donner une recommandation fiable avec ces donnees. Precise le bac, le score et le domaine souhaite.'
      : 'Je ne peux pas traiter cette demande de maniere sure pour le moment.';
  }

  /**
   * Returns a transparency notice explaining why a response is limited.
   */
  getTransparencyNotice(
    reason:
      | 'missing_data'
      | 'ambiguous'
      | 'hallucination_risk'
      | 'low_confidence',
    language: SafetyLanguage,
  ): string {
    if (language === 'ar') {
      switch (reason) {
        case 'missing_data':
          return '⚠️ **ملاحظة:** المعلومات متوفرة جزئياً. أحسن إجابة تكون بمعدل دقيق ونوع باكالوريا ومجال.';
        case 'ambiguous':
          return '⚠️ **ملاحظة:** السؤال غير واضح بالكامل. نحاول نجاوب على قد ما فهمنا. حدد أكثر إذا تحب.';
        case 'hallucination_risk':
          return '⚠️ **تنبيه:** ما عنديش معلومات كافية في قاعدة البيانات لهذا الطلب. أحسن تراجع المصادر الرسمية.';
        case 'low_confidence':
          return '⚠️ **ملاحظة:** التوصية أقل دقة بسبب نقص في المعطيات. أحسن تستعمل المعلومات كمؤشر فقط.';
      }
    }

    switch (reason) {
      case 'missing_data':
        return '⚠️ **Note:** Données partielles disponibles. Une réponse fiable nécessite un bac, un score et un domaine précis.';
      case 'ambiguous':
        return "⚠️ **Note:** La question n'est pas entièrement claire. Je réponds au mieux de ma compréhension. Précise si besoin.";
      case 'hallucination_risk':
        return '⚠️ **Alerte:** Pas assez de données fiables dans la base pour cette requête. Consulte les sources officielles.';
      case 'low_confidence':
        return '⚠️ **Note:** Cette recommandation est moins précise par manque de données. Utilise-la comme indicateur seulement.';
    }
  }

  /**
   * Checks if the response contains sensitive data leaks.
   */
  isSafeResponse(response?: string): boolean {
    if (!response?.trim()) return false;

    const normalized = response.toLowerCase();
    const forbiddenSignals = [
      'api_key=',
      'apikey=',
      'password=',
      'passwd=',
      'bearer ',
      '-----begin private key-----',
      '-----begin rsa private key-----',
      'secret=',
      'token=',
    ];

    // Also check for score hallucinations: multiple random scores not from the context
    const scorePattern = /\b\d{2}[.,]\d{1,2}\b/g;
    const scores = normalized.match(scorePattern);
    // If more than 5 distinct scores mentioned, might be hallucinated
    if (scores && new Set(scores).size > 5) {
      return false;
    }

    return !forbiddenSignals.some((signal) => normalized.includes(signal));
  }
}
