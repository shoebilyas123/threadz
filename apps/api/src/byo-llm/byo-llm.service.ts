import { type ByoLlmConfig, isLocalUrl } from '@brainstormer/shared';
import { Inject, Injectable } from '@nestjs/common';
import { ENV } from '../config/env.js';
import type { Env } from '../config/env.schema.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { type ByoCallConfig, ByoLlmClientService } from './byo-llm-client.service.js';
import { decryptApiKey, encryptApiKey } from './byo-crypto.js';
import type { PutByoConfigDto } from './byo-llm.dto.js';
import { ByoDisabledException, ByoNotConfiguredException } from './byo-llm.errors.js';
import { assertPublicHttpsUrl } from './ssrf-guard.js';

export interface DecryptedByoConfig extends ByoCallConfig {
  enabled: boolean;
}

export interface TestResult {
  ok: boolean;
  message?: string;
}

@Injectable()
export class ByoLlmService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly client: ByoLlmClientService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  /**
   * Guards every BYO entry point while the feature is switched off.
   * @throws ByoDisabledException when BYO_ENABLED is false.
   */
  assertEnabled(): void {
    if (!this.env.BYO_ENABLED) throw new ByoDisabledException();
  }

  private requireEncryptionKey(): string {
    if (!this.env.BYO_ENCRYPTION_KEY) throw new ByoNotConfiguredException();
    return this.env.BYO_ENCRYPTION_KEY;
  }

  /**
   * Reads the user's BYO config for display - the key is never decrypted or returned here.
   * @param userId The owner.
   * @returns The masked config, or null when none is set up.
   */
  async get(userId: string): Promise<ByoLlmConfig | null> {
    this.assertEnabled();
    const row = await this.prisma.byoLlmConfig.findUnique({ where: { userId } });
    return row ? this.toPayload(row) : null;
  }

  /**
   * Reads the user's decrypted BYO config for the server to call directly - only when it's
   * enabled and points at a cloud (non-local) host. A local config is never returned here: the
   * server has no network path to the user's own machine, so the browser calls it itself.
   * @param userId The owner.
   * @returns The decrypted config, or null (fall back to the built-in model).
   */
  async getActiveDecrypted(userId: string): Promise<DecryptedByoConfig | null> {
    if (!this.env.BYO_ENABLED) return null;
    const row = await this.prisma.byoLlmConfig.findUnique({ where: { userId } });
    if (!row || !row.enabled || isLocalUrl(row.baseUrl)) return null;
    if (!row.apiKeyCipher || !row.apiKeyIv || !row.apiKeyTag) return null;

    const apiKey = decryptApiKey(
      { cipher: row.apiKeyCipher, iv: row.apiKeyIv, tag: row.apiKeyTag },
      this.requireEncryptionKey(),
    );
    return {
      enabled: row.enabled,
      providerType: row.providerType,
      baseUrl: row.baseUrl,
      model: row.model,
      apiKey,
    };
  }

  /**
   * Creates or updates the user's BYO config. A cloud (non-local) base URL is SSRF-checked;
   * a local one is accepted as-is since the server will never call it. Omitting `apiKey` keeps
   * whatever key is already stored.
   * @param userId The owner.
   * @param dto The new config.
   * @returns The masked, saved config.
   */
  async upsert(userId: string, dto: PutByoConfigDto): Promise<ByoLlmConfig> {
    this.assertEnabled();
    if (!isLocalUrl(dto.baseUrl)) await assertPublicHttpsUrl(dto.baseUrl);

    const key = dto.apiKey ? encryptApiKey(dto.apiKey, this.requireEncryptionKey()) : undefined;

    const row = await this.prisma.byoLlmConfig.upsert({
      where: { userId },
      create: {
        userId,
        enabled: dto.enabled,
        providerType: dto.providerType,
        baseUrl: dto.baseUrl,
        model: dto.model,
        apiKeyCipher: key?.cipher,
        apiKeyIv: key?.iv,
        apiKeyTag: key?.tag,
        apiKeyLast4: key?.last4,
      },
      update: {
        enabled: dto.enabled,
        providerType: dto.providerType,
        baseUrl: dto.baseUrl,
        model: dto.model,
        ...(key
          ? {
              apiKeyCipher: key.cipher,
              apiKeyIv: key.iv,
              apiKeyTag: key.tag,
              apiKeyLast4: key.last4,
            }
          : {}),
      },
    });

    return this.toPayload(row);
  }

  async delete(userId: string): Promise<void> {
    this.assertEnabled();
    await this.prisma.byoLlmConfig.deleteMany({ where: { userId } });
  }

  /**
   * Tests a cloud BYO config with a trivial Ask call. Local endpoints are never tested from
   * here - the browser tests those directly against the user's own machine.
   */
  async test(userId: string, dto: PutByoConfigDto): Promise<TestResult> {
    this.assertEnabled();
    if (isLocalUrl(dto.baseUrl)) {
      return { ok: false, message: 'Local endpoints are tested from your browser, not the server' };
    }

    await assertPublicHttpsUrl(dto.baseUrl);

    const apiKey = dto.apiKey ?? (await this.storedApiKey(userId));
    if (!apiKey) return { ok: false, message: 'An API key is required to test this provider' };

    try {
      await this.client.ask(
        { providerType: dto.providerType, baseUrl: dto.baseUrl, model: dto.model, apiKey },
        { noteSummary: null, text: 'This is a connection test.', question: 'Reply with "ok".' },
      );
      return { ok: true };
    } catch {
      return {
        ok: false,
        message: 'The provider rejected the request - check the URL, model and key',
      };
    }
  }

  private async storedApiKey(userId: string): Promise<string | null> {
    const row = await this.prisma.byoLlmConfig.findUnique({ where: { userId } });
    if (!row?.apiKeyCipher || !row.apiKeyIv || !row.apiKeyTag) return null;
    return decryptApiKey(
      { cipher: row.apiKeyCipher, iv: row.apiKeyIv, tag: row.apiKeyTag },
      this.requireEncryptionKey(),
    );
  }

  private toPayload(row: {
    enabled: boolean;
    providerType: ByoLlmConfig['providerType'];
    baseUrl: string;
    model: string;
    apiKeyLast4: string | null;
  }): ByoLlmConfig {
    return {
      enabled: row.enabled,
      providerType: row.providerType,
      baseUrl: row.baseUrl,
      model: row.model,
      apiKeyLast4: row.apiKeyLast4,
    };
  }
}
