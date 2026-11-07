import { describe, expect, it } from 'vitest';
import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import { ZodValidationPipe } from '../../src/presentation/pipes/zod-validation.pipe';

const schema = z.object({
  id: z.number().int(),
  name: z.string().min(1),
});

describe('ZodValidationPipe', () => {
  it('returns parsed data for a valid payload', () => {
    const pipe = new ZodValidationPipe(schema);
    expect(pipe.transform({ id: 1, name: 'Postora' })).toEqual({ id: 1, name: 'Postora' });
  });

  it('throws a sanitized BadRequestException for an invalid payload', () => {
    const pipe = new ZodValidationPipe(schema);

    try {
      pipe.transform({ id: 'not-a-number', name: '' });
      expect.unreachable('expected a BadRequestException');
    } catch (error) {
      expect(error).toBeInstanceOf(BadRequestException);
      const response = (error as BadRequestException).getResponse() as {
        details: Array<{ path: string; message: string }>;
      };
      expect(response.details.length).toBeGreaterThan(0);
      expect(JSON.stringify(response.details)).not.toContain('not-a-number');
    }
  });
});
