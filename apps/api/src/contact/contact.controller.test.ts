import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { ContactController } from './contact.controller.js';
import { ContactService } from './contact.service.js';

const requestOtp = vi.fn<() => unknown>();
const submit = vi.fn<() => unknown>();
const findUnique = vi.fn<() => unknown>();

async function buildController(): Promise<ContactController> {
  const moduleRef = await Test.createTestingModule({
    controllers: [ContactController],
  })
    .useMocker((token) => {
      if (token === ContactService) return { requestOtp, submit };
      if (token === PrismaService) return { user: { findUnique } };
      return undefined;
    })
    .compile();
  return moduleRef.get(ContactController);
}

beforeEach(() => {
  requestOtp.mockReset();
  submit.mockReset();
  findUnique.mockReset();
});

describe('ContactController.requestOtp', () => {
  it('delegates to the service', async () => {
    requestOtp.mockResolvedValue(undefined);
    const controller = await buildController();

    const result = await controller.requestOtp({ email: 'a@b.com' });

    expect(requestOtp).toHaveBeenCalledWith('a@b.com');
    expect(result).toEqual({ sent: true });
  });
});

describe('ContactController.submit', () => {
  const body = { name: 'Ada', email: 'a@b.com', category: 'BUG' as const, message: 'It broke' };

  it('passes a null session email when no user id is present', async () => {
    submit.mockResolvedValue(undefined);
    const controller = await buildController();

    await controller.submit(body, undefined);

    expect(findUnique).not.toHaveBeenCalled();
    expect(submit).toHaveBeenCalledWith(body, null);
  });

  it('resolves the session email when a user id is present', async () => {
    findUnique.mockResolvedValue({ email: 'session@b.com' });
    submit.mockResolvedValue(undefined);
    const controller = await buildController();

    await controller.submit(body, 'u1');

    expect(findUnique).toHaveBeenCalledWith({ where: { id: 'u1' }, select: { email: true } });
    expect(submit).toHaveBeenCalledWith(body, 'session@b.com');
  });
});
