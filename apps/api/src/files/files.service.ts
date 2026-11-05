import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AVATAR_MAX_BYTES, NOTE_IMAGE_MAX_BYTES } from '@brainstormer/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { BlobService } from './blob.service.js';
import { detectImageMime } from './image-signature.js';

export type UploadPurpose = 'note' | 'avatar';

const MAX_BYTES: Record<UploadPurpose, number> = {
  note: NOTE_IMAGE_MAX_BYTES,
  avatar: AVATAR_MAX_BYTES,
};

@Injectable()
export class FilesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly blob: BlobService,
  ) {}

  /**
   * Stores an uploaded image after checking its real type and size.
   * @param userId Owner of the file.
   * @param body The uploaded bytes.
   * @param purpose Which size limit applies.
   * @returns The new file's id and media type.
   * @throws BadRequestException when the file is empty, too large or not a supported image.
   */
  async upload(
    userId: string,
    body: Buffer,
    purpose: UploadPurpose,
  ): Promise<{ id: string; contentType: string }> {
    if (body.length === 0) throw new BadRequestException('The file is empty');

    const limit = MAX_BYTES[purpose];
    if (body.length > limit) {
      throw new BadRequestException(`Images must be ${Math.round(limit / 1024 / 1024)}MB or less`);
    }

    const contentType = detectImageMime(body);
    if (!contentType) {
      throw new BadRequestException('Only PNG, JPEG, GIF and WebP images are supported');
    }

    const blobName = await this.blob.upload(userId, body, contentType);
    const file = await this.prisma.file.create({
      data: { userId, blobName, contentType, sizeBytes: body.length },
      select: { id: true },
    });

    return { id: file.id, contentType };
  }

  /**
   * Builds a short-lived URL for a file the user owns.
   * @param userId The requesting user.
   * @param fileId The file to read.
   * @returns A signed URL.
   * @throws NotFoundException when the file does not exist or belongs to someone else.
   */
  async signedUrlFor(userId: string, fileId: string): Promise<string> {
    const file = await this.prisma.file.findFirst({
      where: { id: fileId, userId },
      select: { blobName: true },
    });

    if (!file) throw new NotFoundException('Not found');
    return this.blob.signedUrl(file.blobName);
  }
}
