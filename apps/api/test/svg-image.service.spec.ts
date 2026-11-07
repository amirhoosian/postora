import { describe, it, expect, vi } from 'vitest';
import { SvgImageService } from '../src/infrastructure/image/svg-image.service';
import { detectIsPersianRtl } from '../src/infrastructure/image/typography.config';
import { AppLogger } from '../src/infrastructure/logging/logger.service';

describe('SvgImageService & Typography', () => {
  const mockLogger = {
    log: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
  } as unknown as AppLogger;

  const service = new SvgImageService(mockLogger);

  it('detects Persian RTL text accurately', () => {
    expect(detectIsPersianRtl('سلام پستورا')).toBe(true);
    expect(detectIsPersianRtl('Hello World')).toBe(false);
    expect(detectIsPersianRtl('12345')).toBe(false);
  });

  it('generates SVG with correct RTL attributes for Persian text', () => {
    const svg = service.buildTextSvg('سلام پستورا', 600, 300);
    expect(svg).toContain('direction="rtl"');
    expect(svg).toContain('Vazirmatn');
    expect(svg).toContain('سلام پستورا');
  });

  it('generates SVG with correct LTR attributes for English text', () => {
    const svg = service.buildTextSvg('Postora Foundation', 600, 300);
    expect(svg).toContain('direction="ltr"');
    expect(svg).toContain('Inter');
    expect(svg).toContain('Postora Foundation');
  });
});
