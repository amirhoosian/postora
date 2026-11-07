import { describe, expect, it } from 'vitest';
import { HttpStatus } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { mapPrismaError } from '../../src/presentation/filters/prisma-error.mapper';

describe('mapPrismaError', () => {
  it('maps a unique constraint violation to a conflict', () => {
    const error = new Prisma.PrismaClientKnownRequestError('unique', {
      code: 'P2002',
      clientVersion: 'test',
    });

    const mapped = mapPrismaError(error);

    expect(mapped?.status).toBe(HttpStatus.CONFLICT);
    expect(mapped?.message).not.toContain('unique');
  });

  it('maps a not-found violation to 404', () => {
    const error = new Prisma.PrismaClientKnownRequestError('not found', {
      code: 'P2025',
      clientVersion: 'test',
    });

    expect(mapPrismaError(error)?.status).toBe(HttpStatus.NOT_FOUND);
  });

  it('maps validation errors to a bad request', () => {
    const error = new Prisma.PrismaClientValidationError('validation', { clientVersion: 'test' });

    expect(mapPrismaError(error)?.status).toBe(HttpStatus.BAD_REQUEST);
  });

  it('returns null for non-Prisma errors', () => {
    expect(mapPrismaError(new Error('boom'))).toBeNull();
    expect(mapPrismaError(undefined)).toBeNull();
  });
});
