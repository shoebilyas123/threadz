import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { WaitlistController } from './waitlist.controller.js';
import { WaitlistService } from './waitlist.service.js';

const join = vi.fn<() => unknown>();

async function buildController(): Promise<WaitlistController> {
  const moduleRef = await Test.createTestingModule({
    controllers: [WaitlistController],
  })
    .useMocker((token) => (token === WaitlistService ? { join } : undefined))
    .compile();
  return moduleRef.get(WaitlistController);
}

beforeEach(() => {
  join.mockReset();
});

describe('WaitlistController.join', () => {
  it('delegates to the service and reports joined', async () => {
    join.mockResolvedValue(undefined);
    const controller = await buildController();

    const result = await controller.join({ email: 'a@b.com' });

    expect(join).toHaveBeenCalledWith({ email: 'a@b.com' });
    expect(result).toEqual({ joined: true });
  });
});
