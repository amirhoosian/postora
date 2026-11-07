import { HttpStatus } from '@nestjs/common';
import { Prisma } from '@prisma/client';

export interface MappedError {
  status: number;
  error: string;
  message: string;
}

const KNOWN_ERROR_CODES: Record<string, MappedError> = {
  P2000: {
    status: HttpStatus.BAD_REQUEST,
    error: 'BadRequest',
    message: 'A provided value is too long.',
  },
  P2002: {
    status: HttpStatus.CONFLICT,
    error: 'Conflict',
    message: 'A record with this value already exists.',
  },
  P2003: {
    status: HttpStatus.BAD_REQUEST,
    error: 'BadRequest',
    message: 'A referenced record does not exist.',
  },
  P2025: {
    status: HttpStatus.NOT_FOUND,
    error: 'NotFound',
    message: 'The requested record was not found.',
  },
};

/**
 * Translates known Prisma errors into sanitized HTTP responses without leaking
 * driver internals, SQL fragments, or entity metadata to clients.
 */
export function mapPrismaError(error: unknown): MappedError | null {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return (
      KNOWN_ERROR_CODES[error.code] ?? {
        status: HttpStatus.INTERNAL_SERVER_ERROR,
        error: 'DatabaseError',
        message: 'A database error occurred.',
      }
    );
  }

  if (error instanceof Prisma.PrismaClientValidationError) {
    return {
      status: HttpStatus.BAD_REQUEST,
      error: 'BadRequest',
      message: 'The request contains invalid data.',
    };
  }

  return null;
}
