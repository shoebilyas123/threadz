import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateNoteDto, UpdateNoteDto } from './notes.dto.js';

export interface NoteRow {
  id: string;
  name: string;
  folderId: string | null;
  version: number;
}

export interface NoteDetail extends NoteRow {
  content: string;
  reviewCheckpoint: number;
  reviewSummary: string | null;
}

const SUMMARY_SELECT = { id: true, name: true, folderId: true, version: true } as const;

// Undoes Markdown backslash-escaping of punctuation (the saved content is Markdown-serialized
// while a review's `reviewedText` is plain extracted text, so typed punctuation can round-trip
// escaped even though nothing meaningful changed) and collapses whitespace runs, so a review's
// text is compared to the note's content on its actual characters, not incidental formatting.
function normalizeForMatch(text: string): string {
  return text
    .replace(/\\([*_`[\]()#>~\\])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Reduces text to bare letters and digits so Markdown syntax never makes a stored plain-text
 * block look missing from the note's Markdown content.
 * @param text Plain or Markdown text.
 * @returns The text with every other character run collapsed to a single space.
 */
function normalizeForBlockMatch(text: string): string {
  return text.replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

@Injectable()
export class NotesService {
  constructor(private readonly prisma: PrismaService) {}

  private async assertOwnedFolder(userId: string, folderId: string): Promise<void> {
    const folder = await this.prisma.folder.findFirst({
      where: { id: folderId, userId },
      select: { id: true },
    });
    if (!folder) throw new BadRequestException('That folder does not exist');
  }

  /**
   * Creates a note at the root or inside a folder the user owns.
   * @param userId The owner.
   * @param dto Name and target folder id (`null` for the root).
   * @returns The created note.
   * @throws BadRequestException when the folder does not exist or belongs to someone else.
   */
  async create(userId: string, dto: CreateNoteDto): Promise<NoteRow> {
    if (dto.folderId !== null) await this.assertOwnedFolder(userId, dto.folderId);

    return this.prisma.note.create({
      data: { userId, folderId: dto.folderId, name: dto.name },
      select: SUMMARY_SELECT,
    });
  }

  /**
   * Loads the full content of a note the user owns.
   * @param userId The owner.
   * @param id The note to load.
   * @returns The note, including its Markdown body.
   * @throws NotFoundException when the note does not exist.
   */
  async findOne(userId: string, id: string): Promise<NoteDetail> {
    const note = await this.prisma.note.findFirst({
      where: { id, userId },
      select: { ...SUMMARY_SELECT, content: true, reviewCheckpoint: true, reviewSummary: true },
    });
    if (!note) throw new NotFoundException('Not found');
    return note;
  }

  /**
   * Renames, moves and/or rewrites the content of a note the user owns.
   * @param userId The owner.
   * @param id The note to change.
   * @param dto The fields to change. `version` is required alongside `content` and is checked
   *   against the stored version, so a save from a stale editor is rejected rather than silently
   *   overwriting a newer one.
   * @returns The updated note, with its new version.
   * @throws NotFoundException when the note does not exist.
   * @throws BadRequestException when the target folder does not exist or belongs to someone else.
   * @throws ConflictException when `content` is sent with a `version` that is no longer current.
   */
  async update(userId: string, id: string, dto: UpdateNoteDto): Promise<NoteRow> {
    const existing = await this.prisma.note.findFirst({
      where: { id, userId },
      select: { id: true, version: true },
    });
    if (!existing) throw new NotFoundException('Not found');

    if (dto.folderId !== undefined && dto.folderId !== null) {
      await this.assertOwnedFolder(userId, dto.folderId);
    }

    if (dto.content !== undefined && dto.version !== existing.version) {
      throw new ConflictException('This note changed elsewhere');
    }

    const save = this.prisma.note.update({
      where: { id },
      data: {
        ...(dto.name === undefined ? {} : { name: dto.name }),
        ...(dto.folderId === undefined ? {} : { folderId: dto.folderId }),
        ...(dto.content === undefined ? {} : { content: dto.content }),
        version: { increment: 1 },
      },
      select: SUMMARY_SELECT,
    });

    if (dto.content === undefined) return save;

    const [, , updated] = await Promise.all([
      this.pruneOrphanedReviews(id, dto.content),
      this.pruneOrphanedScannedBlocks(id, dto.content),
      save,
    ]);
    return updated;
  }

  /**
   * Deletes any of a note's scanned blocks whose text no longer appears in the just-saved
   * content, so review context never quotes text the note no longer contains.
   * @param noteId The note being saved.
   * @param content The note's new Markdown content.
   */
  private async pruneOrphanedScannedBlocks(noteId: string, content: string): Promise<void> {
    const blocks = await this.prisma.scannedBlock.findMany({
      where: { noteId },
      select: { id: true, text: true },
    });
    if (blocks.length === 0) return;

    const normalizedContent = normalizeForBlockMatch(content);
    const staleIds = blocks
      .filter((block) => !normalizedContent.includes(normalizeForBlockMatch(block.text)))
      .map((block) => block.id);

    if (staleIds.length > 0) {
      await this.prisma.scannedBlock.deleteMany({ where: { id: { in: staleIds } } });
    }
  }

  /**
   * Deletes any of a note's reviews whose scanned text no longer appears anywhere in the note's
   * just-saved content - the server-side source of truth for "this review's block was deleted",
   * independent of (and not trusting) whatever the client's own live editor state believes.
   * @param noteId The note being saved.
   * @param content The note's new Markdown content.
   */
  private async pruneOrphanedReviews(noteId: string, content: string): Promise<void> {
    const reviews = await this.prisma.review.findMany({
      where: { noteId },
      select: { id: true, reviewedText: true },
    });
    if (reviews.length === 0) return;

    const normalizedContent = normalizeForMatch(content);
    const staleIds = reviews
      .filter((review) => !normalizedContent.includes(normalizeForMatch(review.reviewedText)))
      .map((review) => review.id);

    if (staleIds.length > 0) {
      await this.prisma.review.deleteMany({ where: { id: { in: staleIds } } });
    }
  }

  /**
   * Deletes a note the user owns.
   * @param userId The owner.
   * @param id The note to delete.
   * @throws NotFoundException when the note does not exist.
   */
  async remove(userId: string, id: string): Promise<void> {
    const { count } = await this.prisma.note.deleteMany({ where: { id, userId } });
    if (count === 0) throw new NotFoundException('Not found');
  }
}
