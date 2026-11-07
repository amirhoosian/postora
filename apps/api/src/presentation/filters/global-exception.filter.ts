import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import type { Request, Response } from 'express';
import type { ErrorResponse } from '@postora/contracts';
import { AppLogger } from '../../infrastructure/logging/logger.service';
import { mapPrismaError } from './prisma-error.mapper';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger: AppLogger) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errorName = 'InternalServerError';
    let details: Record<string, unknown> | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'string') {
        message = res;
      } else if (typeof res === 'object' && res !== null) {
        const obj = res as Record<string, unknown>;
        message = (obj['message'] as string) || exception.message;
        errorName = (obj['error'] as string) || exception.name;
        details = obj['details'] as Record<string, unknown> | undefined;
      }
    } else {
      const prismaError = mapPrismaError(exception);
      if (prismaError) {
        status = prismaError.status;
        message = prismaError.message;
        errorName = prismaError.error;
      } else if (exception instanceof Error) {
        message = exception.message;
        errorName = exception.name;
      }
    }

    const errorPayload: ErrorResponse = {
      statusCode: status,
      error: errorName,
      message,
      timestamp: new Date().toISOString(),
      path: request.url,
      ...(details ? { details } : {}),
    };

    if (status >= 500) {
      this.logger.error(
        `[${request.method}] ${request.url} - ${status} ${message}`,
        exception instanceof Error ? exception.stack : undefined,
        'GlobalExceptionFilter',
      );
    } else {
      this.logger.warn(
        `[${request.method}] ${request.url} - ${status} ${message}`,
        'GlobalExceptionFilter',
      );
    }

    response.status(status).json(errorPayload);
  }
}
