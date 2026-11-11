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
  review: {
    findMany: vi.fn<() => unknown>(),
    deleteMany: vi.fn<() => unknown>(),
  },
  scannedBlock: {
    findMany: vi.fn<() => unknown>(),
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
  prisma.review.findMany.mockReset().mockResolvedValue([]);
  prisma.review.deleteMany.mockReset();
  prisma.scannedBlock.findMany.mockReset().mockResolvedValue([]);
  prisma.scannedBlock.deleteMany.mockReset();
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

describe('NotesService.update - orphaned reviews', () => {
  it('never checks reviews on a rename/move-only update', async () => {
    prisma.note.findFirst.mockResolvedValue({ id: 'n1', version: 5 });
    prisma.note.update.mockResolvedValue({ id: 'n1', name: 'New', folderId: null, version: 6 });
    const service = await buildService();

    await service.update(USER, 'n1', { name: 'New' });

    expect(prisma.review.findMany).not.toHaveBeenCalled();
  });

  it('deletes a review whose scanned text is entirely gone from the saved content', async () => {
    prisma.note.findFirst.mockResolvedValue({ id: 'n1', version: 5 });
    prisma.note.update.mockResolvedValue({ id: 'n1', name: 'Idea', folderId: null, version: 6 });
    prisma.review.findMany.mockResolvedValue([{ id: 'r1', reviewedText: 'The claim about X' }]);
    const service = await buildService();

    await service.update(USER, 'n1', { content: 'A totally different paragraph.', version: 5 });

    expect(prisma.review.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ['r1'] } } });
  });

  it('keeps a review whose scanned text is still present', async () => {
    prisma.note.findFirst.mockResolvedValue({ id: 'n1', version: 5 });
    prisma.note.update.mockResolvedValue({ id: 'n1', name: 'Idea', folderId: null, version: 6 });
    prisma.review.findMany.mockResolvedValue([{ id: 'r1', reviewedText: 'The claim about X' }]);
    const service = await buildService();

    await service.update(USER, 'n1', {
      content: 'Some intro.\n\nThe claim about X is still here.',
      version: 5,
    });

    expect(prisma.review.deleteMany).not.toHaveBeenCalled();
  });

  it('does not false-positive on whitespace or Markdown-escaping differences alone', async () => {
    prisma.note.findFirst.mockResolvedValue({ id: 'n1', version: 5 });
    prisma.note.update.mockResolvedValue({ id: 'n1', name: 'Idea', folderId: null, version: 6 });
    prisma.review.findMany.mockResolvedValue([
      { id: 'r1', reviewedText: 'Costs *less* than $5 (roughly)' },
    ]);
    const service = await buildService();

    // The same text, re-serialized to Markdown: escaped punctuation and a reflowed line break.
    await service.update(USER, 'n1', {
      content: 'Costs \\*less\\* than $5\n\\(roughly\\)',
      version: 5,
    });

    expect(prisma.review.deleteMany).not.toHaveBeenCalled();
  });
});

describe('NotesService.update - orphaned scanned blocks', () => {
  beforeEach(() => {
    prisma.note.findFirst.mockResolvedValue({ id: 'n1', version: 5 });
    prisma.note.update.mockResolvedValue({ id: 'n1', name: 'Idea', folderId: null, version: 6 });
  });

  it('never checks scanned blocks on a rename/move-only update', async () => {
    const service = await buildService();

    await service.update(USER, 'n1', { name: 'New' });

    expect(prisma.scannedBlock.findMany).not.toHaveBeenCalled();
  });

  it('deletes a block whose text is gone from the saved content', async () => {
    prisma.scannedBlock.findMany.mockResolvedValue([{ id: 'b1', text: 'The claim about X' }]);
    const service = await buildService();

    await service.update(USER, 'n1', { content: 'A totally different paragraph.', version: 5 });

    expect(prisma.scannedBlock.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ['b1'] } } });
  });

  it('keeps a block whose text is still present', async () => {
    prisma.scannedBlock.findMany.mockResolvedValue([{ id: 'b1', text: 'The claim about X' }]);
    const service = await buildService();

    await service.update(USER, 'n1', {
      content: 'Some intro.\n\nThe claim about X is still here.',
      version: 5,
    });

    expect(prisma.scannedBlock.deleteMany).not.toHaveBeenCalled();
  });

  it('keeps a multi-block scan whose Markdown adds headings, emphasis and list bullets', async () => {
    prisma.scannedBlock.findMany.mockResolvedValue([
      { id: 'b1', text: 'Overview\nCosts less than five\nSecond point here' },
    ]);
    const service = await buildService();

    await service.update(USER, 'n1', {
      content: '## Overview\n\n- Costs **less** than five\n- Second point here',
      version: 5,
    });

    expect(prisma.scannedBlock.deleteMany).not.toHaveBeenCalled();
  });
});

describe('NotesService.remove', () => {
  it('throws NotFoundException when nothing was deleted', async () => {
    prisma.note.deleteMany.mockResolvedValue({ count: 0 });
    const service = await buildService();

    await expect(service.remove(USER, 'n1')).rejects.toThrow(NotFoundException);
  });
});
