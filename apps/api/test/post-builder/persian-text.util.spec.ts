import { describe, expect, it } from 'vitest';
import {
  extractKeywords,
  hasLetters,
  normalizePersianText,
  splitSentences,
  toHashtag,
  truncateAtWord,
} from '../../src/application/post-builder/persian-text.util';

describe('normalizePersianText', () => {
  it('converts Arabic Yeh and Keh to Persian letters', () => {
    expect(normalizePersianText('شاید يك روز')).toBe('شاید یک روز');
  });

  it('removes spaces before Persian punctuation and adds space after', () => {
    expect(normalizePersianText('سلام ،دوست عزیز ؟')).toBe('سلام، دوست عزیز؟');
  });

  it('does not touch Latin dots or colons (URLs, times)', () => {
    expect(normalizePersianText('سایت example.com ساعت 12:30')).toBe('سایت example.com ساعت 12:30');
  });

  it('collapses excessive blank lines and trailing spaces', () => {
    expect(normalizePersianText('خط اول\n\n\n\nخط دوم   ')).toBe('خط اول\n\nخط دوم');
  });

  it('strips invisible control characters but keeps ZWNJ', () => {
    const input = 'می\u200B\u200Cشود';
    expect(normalizePersianText(input)).toBe('می\u200Cشود');
  });
});

describe('splitSentences', () => {
  it('splits on Persian and Latin terminators keeping delimiters', () => {
    const sentences = splitSentences('اول. دوم؟ سوم! چهارم');
    expect(sentences).toEqual(['اول.', 'دوم؟', 'سوم!', 'چهارم']);
  });

  it('returns empty array for empty text', () => {
    expect(splitSentences('   ')).toEqual([]);
  });
});

describe('extractKeywords', () => {
  it('returns significant Persian words without stopwords', () => {
    const keywords = extractKeywords('دوره آموزشی طراحی وب با ابزارهای جدید', 3);
    expect(keywords).not.toContain('با');
    expect(keywords.length).toBeGreaterThan(0);
    expect(keywords.length).toBeLessThanOrEqual(3);
  });

  it('counts repeated words first', () => {
    const keywords = extractKeywords('قیمت قیمت لپ‌تاپ', 2);
    expect(keywords[0]).toBe('قیمت');
  });

  it('returns empty for punctuation-only text', () => {
    expect(extractKeywords('!!! ،،،', 3)).toEqual([]);
  });
});

describe('toHashtag', () => {
  it('strips characters invalid for Telegram hashtags', () => {
    expect(toHashtag('لپ\u200Cتاپ!')).toBe('#لپتاپ');
    expect(toHashtag('web dev')).toBe('#webdev');
  });

  it('returns empty string when nothing survives', () => {
    expect(toHashtag('123'.replace('1', '').replace('2', '').replace('3', ''))).toBe('');
  });
});

describe('truncateAtWord', () => {
  it('returns text unchanged when short enough', () => {
    expect(truncateAtWord('کوتاه', 10)).toBe('کوتاه');
  });

  it('cuts at a word boundary without ellipsis', () => {
    const result = truncateAtWord('یک جملهٔ نسبتاً طولانی برای آزمایش برش', 20);
    expect(result.length).toBeLessThanOrEqual(20);
    expect(result.endsWith('…')).toBe(false);
    expect(result).toBe('یک جملهٔ نسبتاً');
  });
});

describe('hasLetters', () => {
  it('detects Persian and Latin letters', () => {
    expect(hasLetters('سلام')).toBe(true);
    expect(hasLetters('hello')).toBe(true);
    expect(hasLetters('۱۲۳ !!!')).toBe(false);
    expect(hasLetters('')).toBe(false);
  });
});
