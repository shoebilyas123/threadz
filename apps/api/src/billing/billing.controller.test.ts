import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ENV } from '../config/env.js';
import type { Env } from '../config/env.schema.js';
import { BillingController } from './billing.controller.js';
import { BillingService } from './billing.service.js';

const createSubscription = vi.fn<() => unknown>();
const env: Partial<Env> = {};

async function buildController(): Promise<BillingController> {
  const moduleRef = await Test.createTestingModule({
    controllers: [BillingController],
  })
    .useMocker((token) => {
      if (token === BillingService) {
        return { createSubscription, getPricing: vi.fn<() => unknown>() };
      }
      if (token === ENV) return env;
      return undefined;
    })
    .compile();
  return moduleRef.get(BillingController);
}

beforeEach(() => {
  createSubscription.mockReset();
  env.BILLING_FALLBACK_COUNTRY = undefined;
});

describe('BillingController.createSubscription - currency is server-decided', () => {
  it('charges USD for a non-Indian country, ignoring a currency the client sends', async () => {
    const controller = await buildController();

    await controller.createSubscription(
      'user-1',
      { interval: 'MONTHLY', currency: 'INR' } as never,
      'US',
    );

    expect(createSubscription).toHaveBeenCalledWith('user-1', {
      interval: 'MONTHLY',
      currency: 'USD',
    });
  });

  it('charges INR for an Indian country', async () => {
    const controller = await buildController();

    await controller.createSubscription('user-1', { interval: 'MONTHLY' }, 'IN');

    expect(createSubscription).toHaveBeenCalledWith('user-1', {
      interval: 'MONTHLY',
      currency: 'INR',
    });
  });

  it('falls back to BILLING_FALLBACK_COUNTRY when no header is present', async () => {
    env.BILLING_FALLBACK_COUNTRY = 'IN';
    const controller = await buildController();

    await controller.createSubscription('user-1', { interval: 'MONTHLY' }, undefined);

    expect(createSubscription).toHaveBeenCalledWith('user-1', {
      interval: 'MONTHLY',
      currency: 'INR',
    });
  });
});
