import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MailService } from '../mail/mail.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { WaitlistService } from './waitlist.service.js';

const prisma = {
  waitlistSignup: {
    create: vi.fn<() => unknown>(),
  },
};

const mail = {
  sendWaitlistConfirmation: vi.fn<() => unknown>(),
};

async function buildService(): Promise<WaitlistService> {
  const moduleRef = await Test.createTestingModule({
    providers: [WaitlistService],
  })
    .useMocker((token) => {
      if (token === PrismaService) return prisma;
      if (token === MailService) return mail;
      return undefined;
    })
    .compile();
  return moduleRef.get(WaitlistService);
}

beforeEach(() => {
  prisma.waitlistSignup.create.mockReset();
  mail.sendWaitlistConfirmation.mockReset();
});

describe('WaitlistService.join', () => {
  it('stores the email and sends an acknowledgement', async () => {
    prisma.waitlistSignup.create.mockResolvedValue({ id: 'w1', email: 'a@b.com' });
    mail.sendWaitlistConfirmation.mockResolvedValue(undefined);

    const service = await buildService();
    await service.join({ email: 'a@b.com' });

    expect(prisma.waitlistSignup.create).toHaveBeenCalledWith({
      data: { email: 'a@b.com' },
    });
    expect(mail.sendWaitlistConfirmation).toHaveBeenCalledWith('a@b.com');
  });

  it('treats a repeat signup as a silent success and sends no second email', async () => {
    prisma.waitlistSignup.create.mockRejectedValue({ code: 'P2002' });

    const service = await buildService();
    await expect(service.join({ email: 'a@b.com' })).resolves.toBeUndefined();

    expect(mail.sendWaitlistConfirmation).not.toHaveBeenCalled();
  });

  it('rethrows an unrelated database error', async () => {
    prisma.waitlistSignup.create.mockRejectedValue(new Error('connection lost'));

    const service = await buildService();
    await expect(service.join({ email: 'a@b.com' })).rejects.toThrow('connection lost');

    expect(mail.sendWaitlistConfirmation).not.toHaveBeenCalled();
  });
});
