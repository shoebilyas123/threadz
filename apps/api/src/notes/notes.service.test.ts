import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotesService } from './notes.service.js';

const prisma = {
  folder: { findFirst: vi.fn<() => unknown>() },
  note: {
    findFirst: vi.fn<() => unknown>(),
    create: vi.fn<() => unknown>(),
    update: vi.fn<() => unknown>(),
    deleteMany: vi.fn<() => unknown>(),
  },
};

const USER = 'user-1';

async function buildService(): Promise<NotesService> {
  const moduleRef = await Test.createTestingModule({
    providers: [NotesService],
  })
    .useMocker((token) => (token === PrismaService ? prisma : undefined))
    .compile();
  return moduleRef.get(NotesService);
}

beforeEach(() => {
  prisma.folder.findFirst.mockReset();
  for (const fn of Object.values(prisma.note)) fn.mockReset();
});

describe('NotesService.create', () => {
  it('creates a note inside an owned folder', async () => {
    prisma.folder.findFirst.mockResolvedValue({ id: 'folder-1' });
    prisma.note.create.mockResolvedValue({
      id: 'n1',
      name: 'Idea',
      folderId: 'folder-1',
      version: 1,
    });

    const service = await buildService();
    const result = await service.create(USER, { name: 'Idea', folderId: 'folder-1' });

    expect(result.folderId).toBe('folder-1');
  });

  it('rejects a folder that does not belong to the user', async () => {
    prisma.folder.findFirst.mockResolvedValue(null);
    const service = await buildService();

    await expect(service.create(USER, { name: 'Idea', folderId: 'other-folder' })).rejects.toThrow(
      BadRequestException,
    );
    expect(prisma.note.create).not.toHaveBeenCalled();
  });

  it('creates a note at the root without checking folder ownership', async () => {
    prisma.note.create.mockResolvedValue({ id: 'n1', name: 'Idea', folderId: null, version: 1 });

    const service = await buildService();
    const result = await service.create(USER, { name: 'Idea', folderId: null });

    expect(prisma.folder.findFirst).not.toHaveBeenCalled();
    expect(result.folderId).toBeNull();
  });
});

describe('NotesService.update', () => {
  it('throws NotFoundException for a note the user does not own', async () => {
    prisma.note.findFirst.mockResolvedValue(null);
    const service = await buildService();

    await expect(service.update(USER, 'n1', { name: 'New' })).rejects.toThrow(NotFoundException);
  });

  it('rejects moving a note into a folder the user does not own', async () => {
    prisma.note.findFirst.mockResolvedValue({ id: 'n1' });
    prisma.folder.findFirst.mockResolvedValue(null);
    const service = await buildService();

    await expect(service.update(USER, 'n1', { folderId: 'other' })).rejects.toThrow(
      BadRequestException,
    );
    expect(prisma.note.update).not.toHaveBeenCalled();
  });

  it('moves a note to the root without checking folder ownership', async () => {
    prisma.note.findFirst.mockResolvedValue({ id: 'n1', version: 1 });
    prisma.note.update.mockResolvedValue({ id: 'n1', name: 'Idea', folderId: null, version: 2 });

    const service = await buildService();
    const result = await service.update(USER, 'n1', { folderId: null });

    expect(prisma.folder.findFirst).not.toHaveBeenCalled();
    expect(result.folderId).toBeNull();
  });

  it('increments the version on every update', async () => {
    prisma.note.findFirst.mockResolvedValue({ id: 'n1' });
    prisma.note.update.mockResolvedValue({ id: 'n1', name: 'New', folderId: 'f1', version: 2 });

    const service = await buildService();
    await service.update(USER, 'n1', { name: 'New' });

    expect(prisma.note.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ version: { increment: 1 } }) }),
    );
  });

  it('does not require a version to rename a note', async () => {
    prisma.note.findFirst.mockResolvedValue({ id: 'n1', version: 5 });
    prisma.note.update.mockResolvedValue({ id: 'n1', name: 'New', folderId: 'f1', version: 6 });

    const service = await buildService();
    await expect(service.update(USER, 'n1', { name: 'New' })).resolves.toMatchObject({
      version: 6,
    });
  });

  it('saves new content when the sent version matches the stored one', async () => {
    prisma.note.findFirst.mockResolvedValue({ id: 'n1', version: 5 });
    prisma.note.update.mockResolvedValue({ id: 'n1', name: 'Idea', folderId: 'f1', version: 6 });

    const service = await buildService();
    const result = await service.update(USER, 'n1', { content: '# Hello', version: 5 });

    expect(result.version).toBe(6);
    expect(prisma.note.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ content: '# Hello' }) }),
    );
  });

  it('rejects a content save against a stale version', async () => {
    prisma.note.findFirst.mockResolvedValue({ id: 'n1', version: 5 });
    const service = await buildService();

    await expect(service.update(USER, 'n1', { content: '# Hello', version: 4 })).rejects.toThrow(
      ConflictException,
    );
    expect(prisma.note.update).not.toHaveBeenCalled();
  });
});

describe('NotesService.remove', () => {
  it('throws NotFoundException when nothing was deleted', async () => {
    prisma.note.deleteMany.mockResolvedValue({ count: 0 });
    const service = await buildService();

    await expect(service.remove(USER, 'n1')).rejects.toThrow(NotFoundException);
  });
});
