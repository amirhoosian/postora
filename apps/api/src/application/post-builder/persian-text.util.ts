/**
 * Persian-aware text utilities for the deterministic post engine.
 * All normalizations are conservative: they never alter the factual content
 * of the user's words, only character encoding, whitespace and punctuation
 * spacing.
 */

/** Persian/Arabic letters only — digits (U+06F0–U+06F9) and punctuation excluded. */
const PERSIAN_LETTERS = '\u0621-\u064A\u066E-\u06D5\u067E\u0686\u0698\u06A9\u06AF\u06CC';
const ZWNJ = '\u200C';

/** Characters that must never keep a space before them in Persian text. */
const NO_SPACE_BEFORE = / +([،؛؟!…])/g;

/** Safe, standard Persian character normalizations. */
function normalizeChars(input: string): string {
  return input
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ه')
    .replace(/[\u200B\u200D\u200E\u200F\uFEFF]/g, '')
    .replace(/[ \t\u00A0]+/g, ' ');
}

/**
 * Normalizes one block of Persian or mixed text: unifies Persian letters,
 * fixes punctuation spacing, trims trailing whitespace per line and collapses
 * excessive blank lines. Latin punctuation (`.` `:` `,`) is left untouched to
 * protect URLs, decimals and times.
 */
export function normalizePersianText(input: string): string {
  const chars = normalizeChars(input);
  const lines = chars
    .split(/\r?\n/)
    .map((line) =>
      line
        .trim()
        .replace(NO_SPACE_BEFORE, '$1')
        .replace(/([،؛؟!])(?=[\p{L}])/gu, '$1 ')
        .replace(/ {2,}/g, ' '),
    );
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Splits text into sentences using Persian and Latin terminators plus
 * newlines. Delimiters stay attached to their sentence.
 */
export function splitSentences(text: string): string[] {
  const matches = text.match(/[^.؟!?\n]+[.؟!?\n]+|[^.؟!?\n]+$/g) ?? [];
  return matches.map((s) => s.trim()).filter((s) => s.length > 0);
}

const STOPWORDS = new Set([
  'و', 'در', 'به', 'از', 'که', 'این', 'را', 'با', 'برای', 'است', 'می', 'تا', 'هم',
  'روی', 'یا', 'اگر', 'هر', 'همه', 'ولی', 'اما', 'نیز', 'آن', 'ما', 'شما', 'من',
  'درباره', 'شود', 'شد', 'شده', 'های', 'یک', 'بود', 'کرد', 'کند',
  'چه', 'چرا', 'چگونه',
  'the', 'a', 'an', 'of', 'for', 'with', 'and', 'or', 'to', 'in', 'on', 'at',
  'is', 'are', 'be', 'this', 'that',
]);

/**
 * Extracts the most significant words of the text for hashtag generation.
 * Only words that appear in the input are returned; nothing is invented.
 */
export function extractKeywords(text: string, limit: number): string[] {
  const tokens = text.match(new RegExp(`[${PERSIAN_LETTERS}${ZWNJ}]+|[A-Za-z]+`, 'g')) ?? [];
  const counts = new Map<string, number>();
  for (const raw of tokens) {
    const token = raw.replace(new RegExp(`${ZWNJ}`, 'g'), '').toLowerCase();
    if (token.length < 3 || STOPWORDS.has(token)) continue;
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, limit)
    .map(([word]) => word);
}

/** Converts a keyword into a valid Telegram hashtag (no ZWNJ, no punctuation). */
export function toHashtag(keyword: string): string {
  const safe = keyword.replace(new RegExp(`[^${PERSIAN_LETTERS}0-9A-Za-z]`, 'g'), '');
  return safe.length > 0 ? `#${safe}` : '';
}

/**
 * Truncates text at a word boundary without adding ellipsis characters, so
 * derived headlines never contain invented content.
 */
export function truncateAtWord(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > maxLength * 0.5 ? cut.slice(0, lastSpace) : cut).trim();
}

/** True when the text contains at least one letter (Persian or Latin). */
export function hasLetters(text: string): boolean {
  return new RegExp(`[${PERSIAN_LETTERS}A-Za-z]`).test(text);
}
