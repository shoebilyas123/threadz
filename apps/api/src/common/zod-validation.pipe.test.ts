import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { toErrorBody } from './http-error.js';
import { ZodValidationPipe } from './zod-validation.pipe.js';

const schema = z.object({
  name: z.string().min(1),
  intervalSec: z.coerce.number().int().min(10).max(600),
});

const pipe = new ZodValidationPipe(schema);

function capture(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  return undefined;
}

describe('ZodValidationPipe', () => {
  it('returns the parsed value with coercions applied', () => {
    expect(pipe.transform({ name: 'Note', intervalSec: '30' })).toEqual({
      name: 'Note',
      intervalSec: 30,
    });
  });

  it('strips unknown keys', () => {
    expect(pipe.transform({ name: 'Note', intervalSec: 30, isAdmin: true })).toEqual({
      name: 'Note',
      intervalSec: 30,
    });
  });

  it('rejects bad input with a 400 naming each field', () => {
    const error = capture(() => pipe.transform({ name: '', intervalSec: 5 }));

    expect(error).toBeInstanceOf(BadRequestException);
    const body = toErrorBody(error);
    expect(body.statusCode).toBe(400);
    expect(body.message).toContain('name');
    expect(body.message).toContain('intervalSec');
  });
});
