import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUserId } from '../auth/auth.decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  type CreateLocalReviewDto,
  type CreateReviewDto,
  type UpdateReviewAnchorDto,
  createLocalReviewSchema,
  createReviewSchema,
  updateReviewAnchorSchema,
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

  @Delete('reviews/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(@CurrentUserId() userId: string, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.reviews.delete(userId, id);
  }

  @Patch('reviews/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  updateAnchor(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateReviewAnchorSchema)) body: UpdateReviewAnchorDto,
  ): Promise<void> {
    return this.reviews.updateAnchor(userId, id, body);
  }
}
