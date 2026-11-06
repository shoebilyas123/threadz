import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateFolderDto, UpdateFolderDto } from './folders.dto.js';

export interface FolderRow {
  id: string;
  name: string;
  parentId: string | null;
}

const SELECT = { id: true, name: true, parentId: true } as const;

@Injectable()
export class FoldersService {
  constructor(private readonly prisma: PrismaService) {}

  private async assertOwnedFolder(userId: string, folderId: string): Promise<void> {
    const folder = await this.prisma.folder.findFirst({
      where: { id: folderId, userId },
      select: { id: true },
    });
    if (!folder) throw new BadRequestException('That folder does not exist');
  }

  /**
   * Builds the set of every descendant folder id below a given folder.
   * @param userId Owner of the folders.
   * @param rootId The folder whose subtree is walked.
   * @returns Descendant ids, not including rootId itself.
   */
  private async descendantIds(userId: string, rootId: string): Promise<Set<string>> {
    const all = await this.prisma.folder.findMany({
      where: { userId },
      select: { id: true, parentId: true },
    });

    const children = new Map<string, string[]>();
    for (const folder of all) {
      if (!folder.parentId) continue;
      const siblings = children.get(folder.parentId) ?? [];
      siblings.push(folder.id);
      children.set(folder.parentId, siblings);
    }

    const descendants = new Set<string>();
    const queue = [rootId];
    while (queue.length > 0) {
      const current = queue.shift();
      if (current === undefined) break;
      for (const child of children.get(current) ?? []) {
        if (!descendants.has(child)) {
          descendants.add(child);
          queue.push(child);
        }
      }
    }
    return descendants;
  }

  /**
   * Creates a folder, optionally nested inside another folder the user owns.
   * @param userId The owner.
   * @param dto Name and optional parent folder id.
   * @returns The created folder.
   * @throws BadRequestException when the parent does not exist or belongs to someone else.
   */
  async create(userId: string, dto: CreateFolderDto): Promise<FolderRow> {
    if (dto.parentId) await this.assertOwnedFolder(userId, dto.parentId);

    return this.prisma.folder.create({
      data: { userId, name: dto.name, parentId: dto.parentId ?? null },
      select: SELECT,
    });
  }

  /**
   * Renames and/or moves a folder the user owns.
   * @param userId The owner.
   * @param id The folder to change.
   * @param dto The fields to change.
   * @returns The updated folder.
   * @throws NotFoundException when the folder does not exist.
   * @throws BadRequestException when the move would create a cycle or target an invalid parent.
   */
  async update(userId: string, id: string, dto: UpdateFolderDto): Promise<FolderRow> {
    const existing = await this.prisma.folder.findFirst({
      where: { id, userId },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException('Not found');

    if (dto.parentId !== undefined && dto.parentId !== null) {
      if (dto.parentId === id) {
        throw new BadRequestException('A folder cannot be moved into itself');
      }
      await this.assertOwnedFolder(userId, dto.parentId);
      const descendants = await this.descendantIds(userId, id);
      if (descendants.has(dto.parentId)) {
        throw new BadRequestException('A folder cannot be moved into one of its own subfolders');
      }
    }

    return this.prisma.folder.update({
      where: { id },
      data: {
        ...(dto.name === undefined ? {} : { name: dto.name }),
        ...(dto.parentId === undefined ? {} : { parentId: dto.parentId }),
      },
      select: SELECT,
    });
  }

  /**
   * Deletes a folder the user owns. Subfolders and notes cascade.
   * @param userId The owner.
   * @param id The folder to delete.
   * @throws NotFoundException when the folder does not exist.
   */
  async remove(userId: string, id: string): Promise<void> {
    const { count } = await this.prisma.folder.deleteMany({ where: { id, userId } });
    if (count === 0) throw new NotFoundException('Not found');
  }
}
