import {
  type AskOutput,
  type ReviewOutput,
  REVIEW_CONTEXT_MAX_WORDS,
  REVIEW_DEDUP_MAX_FINDINGS,
  assembleReviewContext,
  collectPriorFindings,
  countWords,
  isEmptyReviewOutput,
  reviewUnits,
} from '@brainstormer/shared';
import { Injectable, NotFoundException } from '@nestjs/common';
import { ByoLlmClientService } from '../byo-llm/byo-llm-client.service.js';
import { ByoLlmService, type DecryptedByoConfig } from '../byo-llm/byo-llm.service.js';
import { LlmService } from '../llm/llm.service.js';
import type { LlmCallResult } from '../llm/llm.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UsageService } from '../usage/usage.service.js';
import type {
  CreateLocalReviewDto,
  CreateReviewDto,
  UpdateReviewAnchorDto,
} from './reviews.dto.js';

export interface ReviewRow {
  id: string;
  kind: string;
  source: string;
  anchorFrom: number;
  anchorTo: number;
  reviewedText: string;
  question: string | null;
  output: ReviewOutput | AskOutput;
  createdAt: Date;
}

export interface CreateReviewResult {
  review: ReviewRow | null;
  summary: string;
}

const SELECT = {
  id: true,
  kind: true,
  source: true,
  anchorFrom: true,
  anchorTo: true,
  reviewedText: true,
  question: true,
  output: true,
  createdAt: true,
} as const;

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly llm: LlmService,
    private readonly usage: UsageService,
    private readonly byoLlm: ByoLlmService,
    private readonly byoClient: ByoLlmClientService,
  ) {}

  /**
   * Runs either the user's BYO cloud provider (when configured and enabled) or the built-in
   * model, returning a uniform result shape either way.
   */
  private async runLlm<T>(
    byoConfig: DecryptedByoConfig | null,
    byoCall: (config: DecryptedByoConfig) => Promise<T>,
    builtInCall: () => Promise<LlmCallResult<T>>,
  ): Promise<LlmCallResult<T>> {
    if (byoConfig) {
      const output = await byoCall(byoConfig);
      return { output, inputTokens: 0, outputTokens: 0, model: byoConfig.model };
    }
    return builtInCall();
  }

  /**
   * Records the text an AUTO review scanned so later reviews can use it as context. Runs even
   * when the review found nothing, since the checkpoint advances past that text either way.
   * @param dto The review request; MANUAL and ASK reviews record nothing.
   * @returns A promise that resolves once the block is saved (immediately for non-AUTO).
   */
  private recordScannedBlock(
    dto: Pick<CreateReviewDto, 'kind' | 'noteId' | 'anchorFrom' | 'anchorTo' | 'text'>,
  ): Promise<unknown> {
    if (dto.kind !== 'AUTO') return Promise.resolve();
    return this.prisma.scannedBlock.create({
      data: {
        noteId: dto.noteId,
        anchorFrom: dto.anchorFrom,
        anchorTo: dto.anchorTo,
        text: dto.text,
      },
    });
  }

  /**
   * Loads what a review should see besides its own text: the note's earlier scanned content and
   * the findings already reported. Only blocks ending before the request's anchor are used, so a
   * selection is never judged against a copy of itself.
   * @param dto The review request.
   * @returns Earlier note content within the word budget, and earlier findings (none for Ask).
   */
  private async loadPromptContext(
    dto: Pick<CreateReviewDto, 'kind' | 'noteId' | 'anchorFrom'>,
  ): Promise<{ priorBlocks: string[]; priorFindings: string[] }> {
    const [blocks, reviews] = await Promise.all([
      this.prisma.scannedBlock.findMany({
        where: { noteId: dto.noteId, anchorTo: { lte: dto.anchorFrom } },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: { text: true },
      }),
      dto.kind === 'ASK'
        ? Promise.resolve([])
        : this.prisma.review.findMany({
            where: { noteId: dto.noteId, kind: { not: 'ASK' } },
            orderBy: { createdAt: 'desc' },
            take: REVIEW_DEDUP_MAX_FINDINGS,
            select: { output: true },
          }),
    ]);

    return {
      priorBlocks: assembleReviewContext(blocks, REVIEW_CONTEXT_MAX_WORDS),
      priorFindings: collectPriorFindings(
        reviews.toReversed().map((review) => review.output),
        REVIEW_DEDUP_MAX_FINDINGS,
      ),
    };
  }

  private async assertOwnedNote(
    userId: string,
    noteId: string,
  ): Promise<{ id: string; reviewSummary: string | null }> {
    const note = await this.prisma.note.findFirst({
      where: { id: noteId, userId },
      select: { id: true, reviewSummary: true },
    });
    if (!note) throw new NotFoundException('Not found');
    return note;
  }

  /**
   * Lists every saved review/comment for a note the user owns, oldest first.
   * @param userId The owner.
   * @param noteId The note to list reviews for.
   * @returns The note's saved reviews.
   * @throws NotFoundException when the note does not exist.
   */
  async list(userId: string, noteId: string): Promise<ReviewRow[]> {
    await this.assertOwnedNote(userId, noteId);
    const rows = await this.prisma.review.findMany({
      where: { noteId },
      orderBy: { createdAt: 'asc' },
      select: SELECT,
    });
    return rows as ReviewRow[];
  }

  /**
   * Runs a review or Ask AI call against a piece of a note's text and saves the result - unless
   * a plain review found nothing worth showing. Uses the user's BYO cloud provider when one is
   * configured and enabled (no metering); otherwise the built-in model, priced by the text's
   * length and metered against the user's quota.
   * @param userId The owner of the note.
   * @param dto The anchored text, its kind, and either the review types or the question asked.
   * @returns The saved review (null when a review found nothing) and the updated note summary.
   * @throws NotFoundException when the note does not exist.
   * @throws HttpException 402 when the call would take the cycle past its cap and grace buffer.
   */
  async create(userId: string, dto: CreateReviewDto): Promise<CreateReviewResult> {
    const note = await this.assertOwnedNote(userId, dto.noteId);
    const byoConfig = await this.byoLlm.getActiveDecrypted(userId);

    const words = countWords(dto.text);
    const units = reviewUnits(words);
    if (!byoConfig) await this.usage.ensureQuota(userId, units);
    const source = byoConfig ? 'BYO_CLOUD' : 'BUILT_IN';
    const context = await this.loadPromptContext(dto);

    if (dto.kind === 'ASK') {
      const askInput = {
        noteSummary: note.reviewSummary,
        priorBlocks: context.priorBlocks,
        text: dto.text,
        question: dto.question,
      };
      const call = await this.runLlm(
        byoConfig,
        (config) => this.byoClient.ask(config, askInput),
        () => this.llm.ask(askInput),
      );

      const saved = await this.prisma.review.create({
        data: {
          noteId: dto.noteId,
          userId,
          kind: 'ASK',
          source,
          anchorFrom: dto.anchorFrom,
          anchorTo: dto.anchorTo,
          reviewedText: dto.text,
          question: dto.question,
          output: call.output,
          words,
          units,
        },
        select: SELECT,
      });

      await Promise.all([
        byoConfig
          ? Promise.resolve()
          : this.usage.record({
              userId,
              reviewId: saved.id,
              units,
              inputTokens: call.inputTokens,
              outputTokens: call.outputTokens,
              model: call.model,
            }),
        this.prisma.note.update({
          where: { id: dto.noteId },
          data: { reviewSummary: call.output.summary },
        }),
      ]);

      return { review: saved as ReviewRow, summary: call.output.summary };
    }

    const reviewInput = {
      noteSummary: note.reviewSummary,
      ...context,
      text: dto.text,
      types: dto.types,
    };
    const call = await this.runLlm(
      byoConfig,
      (config) => this.byoClient.review(config, reviewInput),
      () => this.llm.review(reviewInput),
    );

    const empty = isEmptyReviewOutput(call.output);
    let saved: ReviewRow | null = null;

    if (!empty) {
      const row = await this.prisma.review.create({
        data: {
          noteId: dto.noteId,
          userId,
          kind: dto.kind,
          source,
          anchorFrom: dto.anchorFrom,
          anchorTo: dto.anchorTo,
          reviewedText: dto.text,
          output: call.output,
          words,
          units,
        },
        select: SELECT,
      });
      saved = row as ReviewRow;
    }

    await Promise.all([
      byoConfig
        ? Promise.resolve()
        : this.usage.record({
            userId,
            reviewId: saved?.id ?? null,
            units,
            inputTokens: call.inputTokens,
            outputTokens: call.outputTokens,
            model: call.model,
          }),
      this.prisma.note.update({
        where: { id: dto.noteId },
        data: {
          reviewSummary: call.output.summary,
          ...(dto.kind === 'AUTO' ? { reviewCheckpoint: dto.anchorTo } : {}),
        },
      }),
      this.recordScannedBlock(dto),
    ]);

    return { review: saved, summary: call.output.summary };
  }

  /**
   * Saves a review the browser already ran against a local BYO provider (Ollama/LM Studio) -
   * the server has no network path to the user's own machine, so it never calls the model
   * itself here. No word cap, no metering, same empty-output and checkpoint rules as `create`.
   * @param userId The owner of the note.
   * @param dto The anchored text, its kind, and the already-computed, schema-validated output.
   * @returns The saved review (null when a review found nothing) and the updated note summary.
   * @throws NotFoundException when the note does not exist.
   * @throws ByoDisabledException when BYO is switched off.
   */
  async createLocal(userId: string, dto: CreateLocalReviewDto): Promise<CreateReviewResult> {
    this.byoLlm.assertEnabled();
    await this.assertOwnedNote(userId, dto.noteId);
    const words = countWords(dto.text);
    const units = reviewUnits(words);

    if (dto.kind === 'ASK') {
      const saved = await this.prisma.review.create({
        data: {
          noteId: dto.noteId,
          userId,
          kind: 'ASK',
          source: 'BYO_LOCAL',
          anchorFrom: dto.anchorFrom,
          anchorTo: dto.anchorTo,
          reviewedText: dto.text,
          question: dto.question,
          output: dto.output,
          words,
          units,
        },
        select: SELECT,
      });

      await this.prisma.note.update({
        where: { id: dto.noteId },
        data: { reviewSummary: dto.output.summary },
      });

      return { review: saved as ReviewRow, summary: dto.output.summary };
    }

    const empty = isEmptyReviewOutput(dto.output);
    let saved: ReviewRow | null = null;

    if (!empty) {
      const row = await this.prisma.review.create({
        data: {
          noteId: dto.noteId,
          userId,
          kind: dto.kind,
          source: 'BYO_LOCAL',
          anchorFrom: dto.anchorFrom,
          anchorTo: dto.anchorTo,
          reviewedText: dto.text,
          output: dto.output,
          words,
          units,
        },
        select: SELECT,
      });
      saved = row as ReviewRow;
    }

    await Promise.all([
      this.prisma.note.update({
        where: { id: dto.noteId },
        data: {
          reviewSummary: dto.output.summary,
          ...(dto.kind === 'AUTO' ? { reviewCheckpoint: dto.anchorTo } : {}),
        },
      }),
      this.recordScannedBlock(dto),
    ]);

    return { review: saved, summary: dto.output.summary };
  }

  /**
   * Deletes a review the user owns.
   * @param userId The owner.
   * @param reviewId The review to delete.
   * @throws NotFoundException when it doesn't exist or isn't owned by this user.
   */
  async delete(userId: string, reviewId: string): Promise<void> {
    const result = await this.prisma.review.deleteMany({ where: { id: reviewId, userId } });
    if (result.count === 0) throw new NotFoundException('Not found');
  }

  /**
   * Re-anchors a review the user owns - for keeping a comment's saved position in step with
   * edits to its scanned block, so a later reload doesn't seed a stale, out-of-range anchor.
   * @param userId The owner.
   * @param reviewId The review to re-anchor.
   * @param dto The block's current position.
   * @throws NotFoundException when it doesn't exist or isn't owned by this user.
   */
  async updateAnchor(userId: string, reviewId: string, dto: UpdateReviewAnchorDto): Promise<void> {
    const result = await this.prisma.review.updateMany({
      where: { id: reviewId, userId },
      data: { anchorFrom: dto.anchorFrom, anchorTo: dto.anchorTo },
    });
    if (result.count === 0) throw new NotFoundException('Not found');
  }
}
