import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ByoLlmClientService } from '../byo-llm/byo-llm-client.service.js';
import { ByoLlmService } from '../byo-llm/byo-llm.service.js';
import { LlmService } from '../llm/llm.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UsageService } from '../usage/usage.service.js';
import type { CreateLocalReviewDto, CreateReviewDto } from './reviews.dto.js';
import { ReviewsService } from './reviews.service.js';

const prisma = {
  note: { findFirst: vi.fn<() => unknown>(), update: vi.fn<() => unknown>() },
  review: {
    findMany: vi.fn<() => unknown>(),
    create: vi.fn<() => unknown>(),
    deleteMany: vi.fn<() => unknown>(),
    updateMany: vi.fn<() => unknown>(),
  },
};
const llm = { review: vi.fn<() => unknown>(), ask: vi.fn<() => unknown>() };
const usage = { ensureQuota: vi.fn<() => unknown>(), record: vi.fn<() => unknown>() };
const byoLlm = { getActiveDecrypted: vi.fn<() => unknown>() };
const byoClient = { review: vi.fn<() => unknown>(), ask: vi.fn<() => unknown>() };

const USER = 'user-1';
const NOTE = { id: 'note-1', reviewSummary: 'Earlier context.' };

const emptyOutput = {
  factCheck: [],
  misleading: [],
  wrongAssumptions: [],
  summary: 'Updated summary.',
};

const findingOutput = {
  factCheck: ['The claim about X is wrong.'],
  misleading: [],
  wrongAssumptions: [],
  summary: 'Updated summary.',
};

async function buildService(): Promise<ReviewsService> {
  const moduleRef = await Test.createTestingModule({
    providers: [ReviewsService],
  })
    .useMocker((token) => {
      if (token === PrismaService) return prisma;
      if (token === LlmService) return llm;
      if (token === UsageService) return usage;
      if (token === ByoLlmService) return byoLlm;
      if (token === ByoLlmClientService) return byoClient;
      return undefined;
    })
    .compile();
  return moduleRef.get(ReviewsService);
}

const autoDto: CreateReviewDto = {
  kind: 'AUTO',
  noteId: NOTE.id,
  anchorFrom: 0,
  anchorTo: 20,
  text: 'Some paragraph of text that was just written.',
  types: ['FACT_CHECK'],
};

beforeEach(() => {
  prisma.note.findFirst.mockReset().mockResolvedValue(NOTE);
  prisma.note.update.mockReset().mockResolvedValue({});
  prisma.review.findMany.mockReset();
  prisma.review.create.mockReset();
  prisma.review.deleteMany.mockReset();
  prisma.review.updateMany.mockReset();
  llm.review.mockReset();
  llm.ask.mockReset();
  usage.ensureQuota.mockReset().mockResolvedValue(undefined);
  usage.record.mockReset().mockResolvedValue(undefined);
  byoLlm.getActiveDecrypted.mockReset().mockResolvedValue(null);
  byoClient.review.mockReset();
  byoClient.ask.mockReset();
});

describe('ReviewsService.create - ownership and quota', () => {
  it('throws NotFoundException for a note the user does not own', async () => {
    prisma.note.findFirst.mockResolvedValue(null);
    const service = await buildService();

    await expect(service.create(USER, autoDto)).rejects.toThrow(NotFoundException);
    expect(usage.ensureQuota).not.toHaveBeenCalled();
  });

  it('checks quota before calling the LLM', async () => {
    usage.ensureQuota.mockRejectedValue(new Error('402'));
    const service = await buildService();

    await expect(service.create(USER, autoDto)).rejects.toThrow('402');
    expect(llm.review).not.toHaveBeenCalled();
  });

  it("passes the note's rolling summary as context to the LLM", async () => {
    llm.review.mockResolvedValue({
      output: emptyOutput,
      inputTokens: 100,
      outputTokens: 50,
      model: 'claude-haiku-5-5',
    });
    const service = await buildService();

    await service.create(USER, autoDto);

    expect(llm.review).toHaveBeenCalledWith(
      expect.objectContaining({ noteSummary: 'Earlier context.' }),
    );
  });
});

describe('ReviewsService.create - the 256-word cap', () => {
  const longText = Array.from({ length: 257 }, (_, i) => `word${i}`).join(' ');

  it('rejects a MANUAL selection over 256 words', async () => {
    const service = await buildService();
    const dto: CreateReviewDto = { ...autoDto, kind: 'MANUAL', text: longText };

    await expect(service.create(USER, dto)).rejects.toThrow(BadRequestException);
    expect(usage.ensureQuota).not.toHaveBeenCalled();
  });

  it('does not cap an AUTO review, however long the accumulated text is', async () => {
    llm.review.mockResolvedValue({
      output: emptyOutput,
      inputTokens: 100,
      outputTokens: 50,
      model: 'claude-haiku-5-5',
    });
    const service = await buildService();
    const dto: CreateReviewDto = { ...autoDto, kind: 'AUTO', text: longText };

    await expect(service.create(USER, dto)).resolves.toBeTruthy();
  });
});

describe('ReviewsService.create - no findings', () => {
  it('does not save a review row when every category is empty, but still charges a unit', async () => {
    llm.review.mockResolvedValue({
      output: emptyOutput,
      inputTokens: 100,
      outputTokens: 50,
      model: 'claude-haiku-5-5',
    });
    const service = await buildService();

    const result = await service.create(USER, autoDto);

    expect(result.review).toBeNull();
    expect(prisma.review.create).not.toHaveBeenCalled();
    expect(usage.record).toHaveBeenCalledWith(
      expect.objectContaining({ reviewId: null, units: 1 }),
    );
  });

  it('still updates the rolling note summary when there are no findings', async () => {
    llm.review.mockResolvedValue({
      output: emptyOutput,
      inputTokens: 100,
      outputTokens: 50,
      model: 'claude-haiku-5-5',
    });
    const service = await buildService();

    await service.create(USER, autoDto);

    expect(prisma.note.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ reviewSummary: 'Updated summary.' }),
      }),
    );
  });

  it('saves a review row when at least one category has a finding', async () => {
    llm.review.mockResolvedValue({
      output: findingOutput,
      inputTokens: 100,
      outputTokens: 50,
      model: 'claude-haiku-5-5',
    });
    prisma.review.create.mockResolvedValue({ id: 'r1', kind: 'AUTO' });
    const service = await buildService();

    const result = await service.create(USER, autoDto);

    expect(result.review).not.toBeNull();
    expect(prisma.review.create).toHaveBeenCalled();
    expect(usage.record).toHaveBeenCalledWith(expect.objectContaining({ reviewId: 'r1' }));
  });
});

describe('ReviewsService.create - the AUTO checkpoint', () => {
  it('advances Note.reviewCheckpoint to anchorTo after an AUTO review', async () => {
    llm.review.mockResolvedValue({
      output: emptyOutput,
      inputTokens: 100,
      outputTokens: 50,
      model: 'claude-haiku-5-5',
    });
    const service = await buildService();

    await service.create(USER, { ...autoDto, anchorTo: 42 });

    expect(prisma.note.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ reviewCheckpoint: 42 }) }),
    );
  });

  it('does not touch the checkpoint for a MANUAL review', async () => {
    llm.review.mockResolvedValue({
      output: emptyOutput,
      inputTokens: 100,
      outputTokens: 50,
      model: 'claude-haiku-5-5',
    });
    const service = await buildService();

    await service.create(USER, { ...autoDto, kind: 'MANUAL' });

    expect(prisma.note.update).not.toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ reviewCheckpoint: expect.anything() }),
      }),
    );
  });
});

describe('ReviewsService.create - Ask AI', () => {
  const askDto: CreateReviewDto = {
    kind: 'ASK',
    noteId: NOTE.id,
    anchorFrom: 0,
    anchorTo: 10,
    text: 'The selected sentence.',
    question: 'Is this accurate?',
  };

  it('always saves an Ask AI review, even with a short answer', async () => {
    llm.ask.mockResolvedValue({
      output: { answer: ['Yes, that is accurate.'], summary: 'Updated summary.' },
      inputTokens: 80,
      outputTokens: 30,
      model: 'claude-haiku-5-5',
    });
    prisma.review.create.mockResolvedValue({ id: 'r2', kind: 'ASK' });
    const service = await buildService();

    const result = await service.create(USER, askDto);

    expect(result.review).not.toBeNull();
    expect(prisma.review.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ kind: 'ASK', question: 'Is this accurate?' }),
      }),
    );
  });

  it('caps Ask AI selections at 256 words too', async () => {
    const longText = Array.from({ length: 300 }, (_, i) => `word${i}`).join(' ');
    const service = await buildService();

    await expect(service.create(USER, { ...askDto, text: longText })).rejects.toThrow(
      BadRequestException,
    );
  });
});

describe('ReviewsService.create - BYO cloud', () => {
  const byoConfig = {
    enabled: true,
    providerType: 'ANTHROPIC' as const,
    baseUrl: 'https://api.anthropic.com',
    model: 'claude-3-5-sonnet',
    apiKey: 'sk-user-key',
  };

  it('skips the quota check and calls the BYO client instead of the built-in model', async () => {
    byoLlm.getActiveDecrypted.mockResolvedValue(byoConfig);
    byoClient.review.mockResolvedValue(emptyOutput);
    const service = await buildService();

    await service.create(USER, autoDto);

    expect(usage.ensureQuota).not.toHaveBeenCalled();
    expect(llm.review).not.toHaveBeenCalled();
    expect(byoClient.review).toHaveBeenCalledWith(
      byoConfig,
      expect.objectContaining({ noteSummary: 'Earlier context.' }),
    );
  });

  it('does not meter a BYO call', async () => {
    byoLlm.getActiveDecrypted.mockResolvedValue(byoConfig);
    byoClient.review.mockResolvedValue(findingOutput);
    prisma.review.create.mockResolvedValue({ id: 'r1', kind: 'AUTO' });
    const service = await buildService();

    await service.create(USER, autoDto);

    expect(usage.record).not.toHaveBeenCalled();
  });

  it('saves a BYO review with source BYO_CLOUD', async () => {
    byoLlm.getActiveDecrypted.mockResolvedValue(byoConfig);
    byoClient.review.mockResolvedValue(findingOutput);
    prisma.review.create.mockResolvedValue({ id: 'r1', kind: 'AUTO' });
    const service = await buildService();

    await service.create(USER, autoDto);

    expect(prisma.review.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ source: 'BYO_CLOUD' }) }),
    );
  });

  it('does not cap a MANUAL selection over 256 words when BYO is active', async () => {
    byoLlm.getActiveDecrypted.mockResolvedValue(byoConfig);
    byoClient.review.mockResolvedValue(emptyOutput);
    const service = await buildService();
    const longText = Array.from({ length: 300 }, (_, i) => `word${i}`).join(' ');

    await expect(
      service.create(USER, { ...autoDto, kind: 'MANUAL', text: longText }),
    ).resolves.toBeTruthy();
  });
});

describe('ReviewsService.createLocal', () => {
  const localAutoDto: CreateLocalReviewDto = {
    kind: 'AUTO',
    noteId: NOTE.id,
    anchorFrom: 0,
    anchorTo: 20,
    text: 'Some paragraph of text that was just written.',
    types: ['FACT_CHECK'],
    output: emptyOutput,
  };

  it('throws NotFoundException for a note the user does not own', async () => {
    prisma.note.findFirst.mockResolvedValue(null);
    const service = await buildService();

    await expect(service.createLocal(USER, localAutoDto)).rejects.toThrow(NotFoundException);
  });

  it('never checks quota or calls either LLM client', async () => {
    const service = await buildService();

    await service.createLocal(USER, localAutoDto);

    expect(usage.ensureQuota).not.toHaveBeenCalled();
    expect(usage.record).not.toHaveBeenCalled();
    expect(llm.review).not.toHaveBeenCalled();
    expect(byoClient.review).not.toHaveBeenCalled();
  });

  it('does not save a review row when every category is empty', async () => {
    const service = await buildService();

    const result = await service.createLocal(USER, localAutoDto);

    expect(result.review).toBeNull();
    expect(prisma.review.create).not.toHaveBeenCalled();
  });

  it('saves a BYO_LOCAL review row when there is a finding', async () => {
    prisma.review.create.mockResolvedValue({ id: 'r1', kind: 'AUTO' });
    const service = await buildService();

    const result = await service.createLocal(USER, { ...localAutoDto, output: findingOutput });

    expect(result.review).not.toBeNull();
    expect(prisma.review.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ source: 'BYO_LOCAL' }) }),
    );
  });

  it('advances the checkpoint for AUTO but not MANUAL', async () => {
    const service = await buildService();

    await service.createLocal(USER, { ...localAutoDto, anchorTo: 42 });
    expect(prisma.note.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ reviewCheckpoint: 42 }) }),
    );

    prisma.note.update.mockClear();
    await service.createLocal(USER, { ...localAutoDto, kind: 'MANUAL' });
    expect(prisma.note.update).not.toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ reviewCheckpoint: expect.anything() }),
      }),
    );
  });

  it('always saves an Ask AI review', async () => {
    prisma.review.create.mockResolvedValue({ id: 'r2', kind: 'ASK' });
    const service = await buildService();
    const askDto: CreateLocalReviewDto = {
      kind: 'ASK',
      noteId: NOTE.id,
      anchorFrom: 0,
      anchorTo: 10,
      text: 'The selected sentence.',
      question: 'Is this accurate?',
      output: { answer: ['Yes, that is accurate.'], summary: 'Updated summary.' },
    };

    const result = await service.createLocal(USER, askDto);

    expect(result.review).not.toBeNull();
    expect(prisma.review.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ source: 'BYO_LOCAL', kind: 'ASK' }),
      }),
    );
  });
});

describe('ReviewsService.list', () => {
  it('throws NotFoundException for a note the user does not own', async () => {
    prisma.note.findFirst.mockResolvedValue(null);
    const service = await buildService();

    await expect(service.list(USER, NOTE.id)).rejects.toThrow(NotFoundException);
  });

  it("returns the note's saved reviews oldest first", async () => {
    prisma.review.findMany.mockResolvedValue([{ id: 'r1' }, { id: 'r2' }]);
    const service = await buildService();

    const rows = await service.list(USER, NOTE.id);

    expect(rows).toHaveLength(2);
    expect(prisma.review.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: { createdAt: 'asc' } }),
    );
  });
});

describe('ReviewsService.delete', () => {
  it('deletes a review the user owns', async () => {
    prisma.review.deleteMany.mockResolvedValue({ count: 1 });
    const service = await buildService();

    await expect(service.delete(USER, 'review-1')).resolves.toBeUndefined();
    expect(prisma.review.deleteMany).toHaveBeenCalledWith({
      where: { id: 'review-1', userId: USER },
    });
  });

  it('throws NotFoundException when nothing was deleted', async () => {
    prisma.review.deleteMany.mockResolvedValue({ count: 0 });
    const service = await buildService();

    await expect(service.delete(USER, 'review-1')).rejects.toThrow(NotFoundException);
  });
});

describe('ReviewsService.updateAnchor', () => {
  it('re-anchors a review the user owns', async () => {
    prisma.review.updateMany.mockResolvedValue({ count: 1 });
    const service = await buildService();

    await expect(
      service.updateAnchor(USER, 'review-1', { anchorFrom: 5, anchorTo: 15 }),
    ).resolves.toBeUndefined();
    expect(prisma.review.updateMany).toHaveBeenCalledWith({
      where: { id: 'review-1', userId: USER },
      data: { anchorFrom: 5, anchorTo: 15 },
    });
  });

  it('throws NotFoundException when nothing was updated', async () => {
    prisma.review.updateMany.mockResolvedValue({ count: 0 });
    const service = await buildService();

    await expect(
      service.updateAnchor(USER, 'review-1', { anchorFrom: 5, anchorTo: 15 }),
    ).rejects.toThrow(NotFoundException);
  });
});
