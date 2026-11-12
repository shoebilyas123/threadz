import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OtpService } from '../auth/otp.service.js';
import { MailService } from '../mail/mail.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ContactService } from './contact.service.js';

const prisma = {
  contactMessage: {
    count: vi.fn<() => unknown>(),
    create: vi.fn<() => unknown>(),
  },
};

const otp = {
  issue: vi.fn<() => unknown>(),
  consume: vi.fn<() => unknown>(),
};

const mail = {
  sendOtp: vi.fn<() => unknown>(),
  sendContactConfirmation: vi.fn<() => unknown>(),
  sendContactNotification: vi.fn<() => unknown>(),
};

async function buildService(): Promise<ContactService> {
  const moduleRef = await Test.createTestingModule({
    providers: [ContactService],
  })
    .useMocker((token) => {
      if (token === PrismaService) return prisma;
      if (token === OtpService) return otp;
      if (token === MailService) return mail;
      return undefined;
    })
    .compile();
  return moduleRef.get(ContactService);
}

const dto = { name: 'Ada', email: 'a@b.com', category: 'BUG' as const, message: 'It broke' };

beforeEach(() => {
  prisma.contactMessage.count.mockReset();
  prisma.contactMessage.create.mockReset();
  otp.issue.mockReset();
  otp.consume.mockReset();
  mail.sendOtp.mockReset();
  mail.sendContactConfirmation.mockReset();
  mail.sendContactNotification.mockReset();
});

describe('ContactService.requestOtp', () => {
  it('issues a CONTACT-purpose code and emails it', async () => {
    otp.issue.mockResolvedValue('123456');
    const service = await buildService();

    await service.requestOtp('a@b.com');

    expect(otp.issue).toHaveBeenCalledWith('a@b.com', 'CONTACT');
    expect(mail.sendOtp).toHaveBeenCalledWith('a@b.com', '123456');
  });
});

describe('ContactService.submit', () => {
  it('rejects an anonymous submission with no code', async () => {
    const service = await buildService();

    await expect(service.submit(dto, null)).rejects.toThrow('A verification code is required');
    expect(prisma.contactMessage.create).not.toHaveBeenCalled();
  });

  it('verifies the code, stores the message and sends a confirmation when anonymous', async () => {
    otp.consume.mockResolvedValue(undefined);
    prisma.contactMessage.count.mockResolvedValue(0);
    prisma.contactMessage.create.mockResolvedValue({ id: 'c1' });
    const service = await buildService();

    await service.submit({ ...dto, code: '654321' }, null);

    expect(otp.consume).toHaveBeenCalledWith('a@b.com', 'CONTACT', '654321');
    expect(prisma.contactMessage.create).toHaveBeenCalledWith({
      data: { name: 'Ada', email: 'a@b.com', category: 'BUG', message: 'It broke' },
    });
    expect(mail.sendContactConfirmation).toHaveBeenCalledWith('a@b.com');
    expect(mail.sendContactNotification).toHaveBeenCalledWith({
      name: 'Ada',
      email: 'a@b.com',
      category: 'BUG',
      message: 'It broke',
    });
  });

  it('skips the OTP check when a session email is given', async () => {
    prisma.contactMessage.count.mockResolvedValue(0);
    prisma.contactMessage.create.mockResolvedValue({ id: 'c1' });
    const service = await buildService();

    await service.submit(dto, 'session@b.com');

    expect(otp.consume).not.toHaveBeenCalled();
    expect(prisma.contactMessage.create).toHaveBeenCalledWith({
      data: { name: 'Ada', email: 'session@b.com', category: 'BUG', message: 'It broke' },
    });
  });

  it('rejects once the per-email limit is reached', async () => {
    prisma.contactMessage.count.mockResolvedValue(3);
    const service = await buildService();

    await expect(service.submit(dto, 'session@b.com')).rejects.toThrow(
      'Too many messages from this email, try again later',
    );
    expect(prisma.contactMessage.create).not.toHaveBeenCalled();
  });
});
