import type { PostCategoryKey } from './post-builder.types';

export interface PostCategoryDefinition {
  key: PostCategoryKey;
  /** Persian UI label shown on keyboards. */
  fa: string;
  /** English label, kept for future localization. */
  en: string;
  /** Section heading used when organizing a brief into a structured post. */
  briefHeading: string;
  /** Default hashtag for the category (classification, not a fabricated fact). */
  defaultTag: string;
  /** Headline prefix applied to derived headlines in brief mode. */
  headlinePrefix?: string;
}

export const POST_CATEGORIES: Record<PostCategoryKey, PostCategoryDefinition> = {
  news: {
    key: 'news',
    fa: 'خبری',
    en: 'News',
    briefHeading: 'جزئیات خبر',
    defaultTag: 'خبر',
    headlinePrefix: 'خبر:',
  },
  educational: {
    key: 'educational',
    fa: 'آموزشی',
    en: 'Educational',
    briefHeading: 'نکات کلیدی',
    defaultTag: 'آموزش',
  },
  promotional: {
    key: 'promotional',
    fa: 'تبلیغاتی',
    en: 'Promotional',
    briefHeading: 'جزئیات پیشنهاد',
    defaultTag: 'پیشنهاد',
    headlinePrefix: 'پیشنهاد:',
  },
  product: {
    key: 'product',
    fa: 'معرفی محصول',
    en: 'Product introduction',
    briefHeading: 'ویژگی‌ها',
    defaultTag: 'معرفی',
    headlinePrefix: 'معرفی',
  },
  announcement: {
    key: 'announcement',
    fa: 'اطلاعیه',
    en: 'Announcement',
    briefHeading: 'جزئیات اطلاعیه',
    defaultTag: 'اطلاعیه',
    headlinePrefix: 'اطلاعیه:',
  },
  general: {
    key: 'general',
    fa: 'عمومی',
    en: 'General',
    briefHeading: 'جزئیات',
    defaultTag: 'پست',
  },
};

/** Ordered list used for rendering the category keyboard. */
export const CATEGORY_ORDER: PostCategoryKey[] = [
  'news',
  'educational',
  'promotional',
  'product',
  'announcement',
  'general',
];

export function getCategory(key: PostCategoryKey): PostCategoryDefinition {
  return POST_CATEGORIES[key];
}
