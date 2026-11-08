import { describe, expect, it } from 'vitest';
import {
  TELEGRAM_CHUNK_TARGET,
  escapeHtml,
  renderPostChunks,
} from '../../src/application/post-builder/telegram-html.util';
import type { ComposedPost, PostBlock } from '../../src/application/post-builder/post-builder.types';

function makePost(overrides: Partial<ComposedPost> = {}): ComposedPost {
  const blocks: PostBlock[] = overrides.blocks ?? [{ paragraphs: ['یک پاراگراف ساده.'] }];
  const post: ComposedPost = {
    headline: overrides.headline ?? 'تیتر نمونه',
    blocks,
    closing: overrides.closing,
    hashtags: overrides.hashtags ?? [],
    html: '',
    length: 0,
  };
  const chunks = renderPostChunks(post);
  post.html = chunks.join('\n\n');
  post.length = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  return post;
}

describe('escapeHtml', () => {
  it('escapes the three Telegram HTML entities', () => {
    expect(escapeHtml('<b>خبر & "مهم"></b>')).toBe('&lt;b&gt;خبر &amp; "مهم"&gt;&lt;/b&gt;');
  });

  it('leaves clean Persian text untouched', () => {
    expect(escapeHtml('سلام دنیا')).toBe('سلام دنیا');
  });
});

describe('renderPostChunks', () => {
  it('renders headline as bold first chunk content', () => {
    const chunks = renderPostChunks(makePost());
    expect(chunks).toHaveLength(1);
    expect(chunks[0]).toBe('<b>تیتر نمونه</b>\n\nیک پاراگراف ساده.');
  });

  it('escapes user content inside blocks', () => {
    const chunks = renderPostChunks(makePost({ blocks: [{ paragraphs: ['a < b & c'] }] }));
    expect(chunks[0]).toContain('a &lt; b &amp; c');
  });

  it('renders bullets, closing and hashtags as separate parts', () => {
    const chunks = renderPostChunks(
      makePost({
        blocks: [{ heading: 'ویژگی‌ها', bullets: ['سریع', 'ارزان'] }],
        closing: 'همین حالا اقدام کنید!',
        hashtags: ['#پیشنهاد', '#خرید'],
      }),
    );
    expect(chunks[0]).toBe(
      '<b>تیتر نمونه</b>\n\n<b>ویژگی‌ها</b>\n\n• سریع\n• ارزان\n\n<i>همین حالا اقدام کنید!</i>\n\n#پیشنهاد #خرید',
    );
  });

  it('splits long posts into chunks that never break HTML tags', () => {
    const longParagraph = 'متن آزمایشی طولانی. '.repeat(200);
    const post = makePost({
      blocks: Array.from({ length: 6 }, () => ({ paragraphs: [longParagraph] })),
    });
    const chunks = renderPostChunks(post);
    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(TELEGRAM_CHUNK_TARGET + 50);
      const boldOpen = (chunk.match(/<b>/g) ?? []).length;
      const boldClose = (chunk.match(/<\/b>/g) ?? []).length;
      expect(boldOpen).toBe(boldClose);
      expect(chunk.startsWith('<b>')).toBe(chunk === chunks[0]);
    }
  });

  it('hard-splits an oversized escaped paragraph below the Telegram hard limit', () => {
    const hostile = '&'.repeat(4000);
    const chunks = renderPostChunks(makePost({ blocks: [{ paragraphs: [hostile] }] }));
    expect(chunks.length).toBeGreaterThan(1);
    chunks.forEach((chunk, index) => {
      expect(chunk.length).toBeLessThanOrEqual(4096);
      const lines = chunk.split('\n\n');
      if (index === 0) {
        // The first chunk opens with the bold headline.
        expect(lines[0]).toBe('<b>تیتر نمونه</b>');
      } else {
        // Every other chunk must consist of complete &amp; entities only.
        for (const line of lines) {
          expect(line).toMatch(/^(&amp;)+$/);
        }
      }
    });
  });

  it('keeps hashtags in the final chunk only', () => {
    const longParagraph = 'متن آزمایشی طولانی. '.repeat(200);
    const chunks = renderPostChunks(
      makePost({
        blocks: Array.from({ length: 6 }, () => ({ paragraphs: [longParagraph] })),
        hashtags: ['#آزمون'],
      }),
    );
    expect(chunks[chunks.length - 1].endsWith('#آزمون')).toBe(true);
  });
});
