import { BadRequestException, PipeTransform } from '@nestjs/common';
import { ZodError, type ZodSchema } from 'zod';

export interface SanitizedValidationIssue {
  path: string;
  message: string;
}

/**
 * Validates an inbound value against a runtime Zod schema and returns sanitized
 * error details (field path and message only) without echoing received values.
 */
export class ZodValidationPipe implements PipeTransform {
  constructor(private readonly schema: ZodSchema) {}

  transform(value: unknown): unknown {
    const result = this.schema.safeParse(value);

    if (result.success) {
      return result.data;
    }

    const issues: SanitizedValidationIssue[] = result.error.issues.map(issue => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));

    throw new BadRequestException({
      message: 'Validation failed',
      error: 'BadRequest',
      details: issues,
    });
  }
}

export function isZodError(error: unknown): error is ZodError {
  return error instanceof ZodError;
}
