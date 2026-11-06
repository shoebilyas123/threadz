import {
  Body,
  Controller,
  Delete,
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
  type CreateFolderDto,
  type UpdateFolderDto,
  createFolderSchema,
  updateFolderSchema,
} from './folders.dto.js';
import { type FolderRow, FoldersService } from './folders.service.js';

@Controller('folders')
export class FoldersController {
  constructor(private readonly folders: FoldersService) {}

  @Post()
  create(
    @CurrentUserId() userId: string,
    @Body(new ZodValidationPipe(createFolderSchema)) body: CreateFolderDto,
  ): Promise<FolderRow> {
    return this.folders.create(userId, body);
  }

  @Patch(':id')
  update(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateFolderSchema)) body: UpdateFolderDto,
  ): Promise<FolderRow> {
    return this.folders.update(userId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUserId() userId: string, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.folders.remove(userId, id);
  }
}
