import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { CurrentUserId } from '../auth/auth.decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  type CreateLocalReviewDto,
  type CreateReviewDto,
  createLocalReviewSchema,
  createReviewSchema,
} from './reviews.dto.js';
import { type CreateReviewResult, type ReviewRow, ReviewsService } from './reviews.service.js';

@Controller()
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get('notes/:noteId/reviews')
  list(
    @CurrentUserId() userId: string,
    @Param('noteId', ParseUUIDPipe) noteId: string,
  ): Promise<ReviewRow[]> {
    return this.reviews.list(userId, noteId);
  }

  @Post('reviews')
  create(
    @CurrentUserId() userId: string,
    @Body(new ZodValidationPipe(createReviewSchema)) body: CreateReviewDto,
  ): Promise<CreateReviewResult> {
    return this.reviews.create(userId, body);
  }

  @Post('reviews/local')
  createLocal(
    @CurrentUserId() userId: string,
    @Body(new ZodValidationPipe(createLocalReviewSchema)) body: CreateLocalReviewDto,
  ): Promise<CreateReviewResult> {
    return this.reviews.createLocal(userId, body);
  }
}
