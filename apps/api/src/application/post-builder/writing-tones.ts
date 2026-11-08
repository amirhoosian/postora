import type { WritingToneKey } from './post-builder.types';

export interface WritingToneDefinition {
  key: WritingToneKey;
  /** Persian UI label shown on keyboards. */
  fa: string;
  /** English label, kept for future localization. */
  en: string;
  /**
   * Greeting template used only in brief mode, where it frames the user's
   * facts without replacing them. Raw mode keeps the user's own opening.
   */
  opener?: string;
  /** Call-to-action template. Generic invitation only; never a fact. */
  cta: string;
  /** Short structural connective used to introduce a body section. */
  leadIn: string;
}

export const WRITING_TONES: Record<WritingToneKey, WritingToneDefinition> = {
  professional: {
    key: 'professional',
    fa: 'حرفه‌ای',
    en: 'Professional',
    cta: 'برای دریافت اطلاعات بیشتر با ما در ارتباط باشید.',
    leadIn: 'در ادامه مهم‌ترین موارد را می‌خوانید:',
  },
  friendly: {
    key: 'friendly',
    fa: 'صمیمی',
    en: 'Friendly',
    opener: 'سلام! 👋',
    cta: 'سوالی دارید؟ همین‌جا بپرسید.',
    leadIn: 'خلاصه‌اش این است:',
  },
  formal: {
    key: 'formal',
    fa: 'رسمی',
    en: 'Formal',
    opener: 'با سلام و احترام؛',
    cta: 'در صورت نیاز به اطلاعات بیشتر، با ما تماس بگیرید.',
    leadIn: 'بدین‌وسیله موارد ذیل به اطلاع می‌رسد:',
  },
  marketing: {
    key: 'marketing',
    fa: 'تبلیغاتی',
    en: 'Marketing',
    opener: 'مختصر و مفید بگوییم:',
    cta: 'همین حالا فرصت را از دست ندهید!',
    leadIn: 'آنچه باید بدانید:',
  },
};

/** Ordered list used for rendering the tone keyboard. */
export const TONE_ORDER: WritingToneKey[] = ['professional', 'friendly', 'formal', 'marketing'];

export function getTone(key: WritingToneKey): WritingToneDefinition {
  return WRITING_TONES[key];
}
