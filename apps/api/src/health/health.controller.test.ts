import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { HealthController } from './health.controller.js';

const isReachable = vi.fn<() => Promise<boolean>>();

async function buildController(): Promise<HealthController> {
  const moduleRef = await Test.createTestingModule({
    controllers: [HealthController],
  })
    .useMocker((token) => (token === PrismaService ? { isReachable } : undefined))
    .compile();
  return moduleRef.get(HealthController);
}

beforeEach(() => {
  isReachable.mockReset();
});

describe('HealthController', () => {
  it('reports ok when the database answers', async () => {
    isReachable.mockResolvedValue(true);
    const result = await (await buildController()).check();
    expect(result).toMatchObject({ status: 'ok', database: 'up' });
    expect(result.uptime).toBeGreaterThanOrEqual(0);
  });

  it('reports degraded when the database does not answer', async () => {
    isReachable.mockResolvedValue(false);
    expect(await (await buildController()).check()).toMatchObject({
      status: 'degraded',
      database: 'down',
    });
  });
});
