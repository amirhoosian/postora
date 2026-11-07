export interface TypographyConfig {
  fontFamilyPersian: string;
  fontFamilyEnglish: string;
  defaultDirection: 'rtl' | 'ltr';
  fallbackFonts: string[];
}

export const DEFAULT_TYPOGRAPHY_CONFIG: TypographyConfig = {
  fontFamilyPersian: 'Vazirmatn, Shabnam, Tahoma, sans-serif',
  fontFamilyEnglish: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  defaultDirection: 'rtl',
  fallbackFonts: ['DejaVu Sans', 'Arial', 'sans-serif'],
};

export function resolveFontFamily(isRtl: boolean): string {
  return isRtl
    ? DEFAULT_TYPOGRAPHY_CONFIG.fontFamilyPersian
    : DEFAULT_TYPOGRAPHY_CONFIG.fontFamilyEnglish;
}

export function detectIsPersianRtl(text: string): boolean {
  // Regex matching Arabic/Persian Unicode character ranges
  const persianArabicRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  return persianArabicRegex.test(text);
}
