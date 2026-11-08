import { describe, expect, it } from 'vitest';
import { PostComposerService } from '../../src/application/post-builder/post-composer.service';
import { WRITING_TONES } from '../../src/application/post-builder/writing-tones';
import { POST_CATEGORIES } from '../../src/application/post-builder/post-categories';
import type { ComposeOptions, PostCategoryKey, WritingToneKey } from '../../src/application/post-builder/post-builder.types';
import { renderPostChunks } from '../../src/application/post-builder/telegram-html.util';

const composer = new PostComposerService();

const RAW_NEWS = `افتتاح شعبه جدید
امروز شعبه جدید ما در تهران افتتاح شد.
آدرس: خیابان ولیعصر، پلاک ۱۲
- پذیرایی رایگان
- تخفیف ۲۰ درصدی

امروز شعبه جدید ما در تهران افتتاح شد.`;

const BRIEF = `معرفی کتاب آموزش فارسی
کتاب ۲۰۰ صفحه‌ای است
نویسنده: علی رضایی
مناسب برای مبتدیان`;

function options(overrides: Partial<ComposeOptions> = {}): ComposeOptions {
  return {
    category: 'general',
    tone: 'professional',
    variant: 0,
    headlineIndex: 0,
    withCta: false,
    withHashtags: false,
    compact: false,
    ...overrides,
  };
}

/** All ASCII/Persian digit runs that appear in the rendered output. */
function digitsOf(text: string): string[] {
  return text.match(/[0-9۰-۹]+/g) ?? [];
}

describe('PostComposerService — input validation', () => {
  it('rejects empty, whitespace and punctuation-only input', () => {
    expect(composer.compose('', 'raw', options())).toBeNull();
    expect(composer.compose('   \n  ', 'brief', options())).toBeNull();
    expect(composer.compose('!!! ،،، ...', 'raw', options())).toBeNull();
  });

  it('rejects input without any letters', () => {
    expect(composer.compose('۱۲۳ ۴۵۶', 'raw', options())).toBeNull();
  });
});

describe('PostComposerService — raw text processing', () => {
  it('uses the short first line as headline', () => {
    const post = composer.compose(RAW_NEWS, 'raw', options({ category: 'news' }));
    expect(post).not.toBeNull();
    expect(post!.headline).toBe('افتتاح شعبه جدید');
  });

  it('preserves every user fact verbatim in the output', () => {
    const post = composer.compose(RAW_NEWS, 'raw', options());
    expect(post!.html).toContain('خیابان ولیعصر، پلاک ۱۲');
    expect(post!.html).toContain('پذیرایی رایگان');
    expect(post!.html).toContain('تخفیف ۲۰ درصدی');
  });

  it('removes duplicated lines without losing information', () => {
    const post = composer.compose(RAW_NEWS, 'raw', options());
    expect(post!.html).not.toContain('• افتتاح شعبه جدید');
    // The sentence still exists exactly once
    expect(post!.html.split('امروز شعبه جدید ما در تهران افتتاح شد.').length - 1).toBe(1);
  });

  it('normalizes Persian typography (Arabic chars, spacing)', () => {
    const post = composer.compose('خبر مهم يك كارت جدید\nمتن تست.', 'raw', options());
    expect(post!.html).toContain('یک');
    expect(post!.html).toContain('کارت');
  });

  it('converts dash lines to bullets', () => {
    const post = composer.compose(RAW_NEWS, 'raw', options());
    expect(post!.html).toContain('• پذیرایی رایگان');
  });

  it('never introduces digits that are absent from the input', () => {
    const post = composer.compose(RAW_NEWS, 'raw', options());
    for (const digit of digitsOf(post!.html)) {
      expect(digitsOf(RAW_NEWS)).toContain(digit);
    }
  });
});

describe('PostComposerService — brief construction', () => {
  it('organizes brief facts into intro and body without inventing content', () => {
    const post = composer.compose(BRIEF, 'brief', options({ category: 'product' }));
    expect(post!.headline).toContain('معرفی کتاب آموزش فارسی');
    expect(post!.html).toContain('کتاب ۲۰۰ صفحه‌ای است');
    expect(post!.html).toContain('نویسنده: علی رضایی');
    expect(post!.html).toContain('مناسب برای مبتدیان');
    for (const digit of digitsOf(post!.html)) {
      expect(digitsOf(BRIEF)).toContain(digit);
    }
  });

  it('uses the category body heading when several facts exist', () => {
    const post = composer.compose(BRIEF, 'brief', options({ category: 'product' }));
    expect(post!.blocks.some((b) => b.heading === POST_CATEGORIES.product.briefHeading)).toBe(true);
  });

  it('renders each supported category with its own heading', () => {
    for (const key of Object.keys(POST_CATEGORIES) as PostCategoryKey[]) {
      const post = composer.compose(BRIEF, 'brief', options({ category: key }));
      expect(post).not.toBeNull();
      if ((post!.blocks.at(-1)?.bullets?.length ?? 0) >= 2) {
        expect(post!.blocks.at(-1)!.heading).toBe(POST_CATEGORIES[key].briefHeading);
      }
    }
  });

  it('single-fact brief produces a post without a body heading', () => {
    const post = composer.compose('فقط یک جملهٔ ساده برای پست', 'brief', options());
    expect(post).not.toBeNull();
    expect(post!.blocks.every((b) => !b.heading)).toBe(true);
  });

  it('applies the tone opener in brief mode for the given tones', () => {
    for (const tone of ['friendly', 'formal', 'marketing'] as WritingToneKey[]) {
      const post = composer.compose(BRIEF, 'brief', options({ tone }));
      expect(post!.html).toContain(WRITING_TONES[tone].opener!);
    }
  });

  it('keeps the professional tone free of greetings', () => {
    const post = composer.compose(BRIEF, 'brief', options({ tone: 'professional' }));
    expect(post!.html).not.toContain('سلام');
  });
});

describe('PostComposerService — refinements', () => {
  it('creates a structurally different alternative without changing facts', () => {
    const first = composer.compose(BRIEF, 'brief', options({ category: 'news' }));
    const second = composer.compose(BRIEF, 'brief', options({ category: 'news', variant: 1 }));
    expect(first!.html).not.toBe(second!.html);
    for (const fact of ['کتاب ۲۰۰ صفحه‌ای است', 'نویسنده: علی رضایی', 'مناسب برای مبتدیان']) {
      expect(second!.html).toContain(fact);
    }
  });

  it('cycles headline variants on demand', () => {
    const headlines = new Set<string>();
    for (let i = 0; i < 3; i += 1) {
      const post = composer.compose(BRIEF, 'brief', options({ category: 'news', headlineIndex: i }));
      headlines.add(post!.headline);
    }
    expect(headlines.size).toBe(3);
  });

  it('adds and removes the tone call-to-action on toggle', () => {
    const withCta = composer.compose(BRIEF, 'brief', options({ tone: 'marketing', withCta: true }));
    expect(withCta!.closing).toBe(WRITING_TONES.marketing.cta);
    expect(withCta!.html).toContain(`<i>${WRITING_TONES.marketing.cta}</i>`);
    const withoutCta = composer.compose(BRIEF, 'brief', options({ tone: 'marketing' }));
    expect(withoutCta!.closing).toBeUndefined();
  });

  it('derives hashtags only from input words and the category tag', () => {
    const post = composer.compose(BRIEF, 'brief', options({ withHashtags: true, category: 'educational' }));
    expect(post!.hashtags).toContain('#آموزش');
    const zwnjFreeBrief = BRIEF.replace(/\u200C/g, '');
    expect(post!.hashtags.every((tag) => tag === '#آموزش' || zwnjFreeBrief.includes(tag.slice(1)))).toBe(true);
  });

  it('compact mode drops decorative headings but keeps all facts', () => {
    const raw = `تیتر اصلی

مقدمهٔ نسبتاً بلندی که در پست ظاهر می‌شود و چند جمله دارد. جملهٔ دوم هم اینجاست.

بخش اول:
جزئیات نخست ماجرا
جزئیات دوم ماجرا`;
    const normal = composer.compose(raw, 'raw', options({ category: 'announcement' }));
    const compact = composer.compose(raw, 'raw', options({ category: 'announcement', compact: true }));
    expect(normal!.blocks.some((b) => b.heading === 'بخش اول')).toBe(true);
    expect(compact!.blocks.some((b) => b.heading === 'بخش اول')).toBe(false);
    expect(compact!.html).toContain('جزئیات نخست ماجرا');
    expect(compact!.html).toContain('جزئیات دوم ماجرا');
    expect(compact!.length).toBeLessThan(normal!.length);
  });
});

describe('PostComposerService — Telegram output quality', () => {
  it('escapes HTML special characters of user content', () => {
    const post = composer.compose('قیمت <۱۰۰ و سرچ <b>تگ</b> & بیشتر', 'raw', options());
    expect(post!.html).toContain('&lt;b&gt;تگ&lt;/b&gt;');
    expect(post!.html).toContain('&lt;۱۰۰');
    expect(post!.html).not.toContain('<b>تگ</b>');
  });

  it('never produces a chunk above the Telegram message limit', () => {
    const post = composer.compose(`${'متن طولانی برای آزمایش. '.repeat(150)}`, 'raw', options());
    for (const chunk of renderPostChunks(post!)) {
      expect(chunk.length).toBeLessThanOrEqual(4096);
    }
  });

  it('renders valid Telegram HTML with balanced bold tags', () => {
    const post = composer.compose(BRIEF, 'brief', options({ withCta: true, withHashtags: true }));
    const open = (post!.html.match(/<b>/g) ?? []).length;
    const close = (post!.html.match(/<\/b>/g) ?? []).length;
    expect(open).toBe(close);
    expect(open).toBeGreaterThan(0);
  });
});
