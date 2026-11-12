import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  NotFoundException,
} from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { toErrorBody } from './http-error.js';

describe('toErrorBody', () => {
  it('keeps the status and message of an HttpException', () => {
    expect(toErrorBody(new NotFoundException('No such note'))).toEqual({
      statusCode: 404,
      error: 'NOT_FOUND',
      message: 'No such note',
    });
    expect(toErrorBody(new ForbiddenException()).statusCode).toBe(403);
  });

  it('joins the message array a validation pipe produces', () => {
    const exception = new BadRequestException(['name is required', 'name is too long']);
    expect(toErrorBody(exception).message).toBe('name is required, name is too long');
  });

  it('passes through a string code carried by the exception response', () => {
    const exception = new HttpException({ message: 'Down', code: 'SOME_CODE' }, 503);
    expect(toErrorBody(exception)).toEqual({
      statusCode: 503,
      error: 'SERVICE_UNAVAILABLE',
      message: 'Down',
      code: 'SOME_CODE',
    });
    expect(toErrorBody(new NotFoundException('x'))).not.toHaveProperty('code');
  });

  it('maps known Prisma codes onto statuses', () => {
    expect(toErrorBody({ code: 'P2002' })).toEqual({
      statusCode: 409,
      error: 'CONFLICT',
      message: 'That name is already taken',
    });
    expect(toErrorBody({ code: 'P2025' }).statusCode).toBe(404);
    expect(toErrorBody({ code: 'P2003' }).statusCode).toBe(400);
  });

  it('hides anything else behind a generic 500', () => {
    const leaky = new Error('connect ECONNREFUSED 10.0.0.5:5432 password=hunter2');
    expect(toErrorBody(leaky)).toEqual({
      statusCode: 500,
      error: 'INTERNAL_SERVER_ERROR',
      message: 'Something went wrong',
    });
    expect(toErrorBody({ code: 'P1001' }).statusCode).toBe(500);
    expect(toErrorBody('boom').statusCode).toBe(500);
  });
});
