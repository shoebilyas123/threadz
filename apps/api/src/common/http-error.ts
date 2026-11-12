import { HttpException, HttpStatus } from '@nestjs/common';

export interface ErrorBody {
  statusCode: number;
  error: string;
  message: string;
  code?: string;
}

const PRISMA_STATUS: Record<string, HttpStatus> = {
  P2002: HttpStatus.CONFLICT,
  P2003: HttpStatus.BAD_REQUEST,
  P2025: HttpStatus.NOT_FOUND,
};

const PRISMA_MESSAGE: Record<string, string> = {
  P2002: 'That name is already taken',
  P2003: 'A referenced record does not exist',
  P2025: 'Not found',
};

function isPrismaKnownError(error: unknown): error is { code: string } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof (error as { code: unknown }).code === 'string' &&
    /^P\d{4}$/.test((error as { code: string }).code)
  );
}

function fromHttpException(exception: HttpException): ErrorBody {
  const status = exception.getStatus();
  const response = exception.getResponse();
  const { message = exception.message, code } =
    typeof response === 'string'
      ? { message: response, code: undefined }
      : (response as { message?: string | string[]; code?: unknown });

  return {
    statusCode: status,
    error: HttpStatus[status] ?? 'ERROR',
    message: Array.isArray(message) ? message.join(', ') : message,
    ...(typeof code === 'string' ? { code } : {}),
  };
}

/**
 * Turns any thrown value into a safe response body.
 * @param exception The value that was thrown.
 * @returns The status, error name and a message safe to send to a client.
 */
export function toErrorBody(exception: unknown): ErrorBody {
  if (exception instanceof HttpException) return fromHttpException(exception);

  if (isPrismaKnownError(exception)) {
    const status = PRISMA_STATUS[exception.code];
    if (status) {
      return {
        statusCode: status,
        error: HttpStatus[status] ?? 'ERROR',
        message: PRISMA_MESSAGE[exception.code] ?? 'Request failed',
      };
    }
  }

  return {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    error: 'INTERNAL_SERVER_ERROR',
    message: 'Something went wrong',
  };
}
