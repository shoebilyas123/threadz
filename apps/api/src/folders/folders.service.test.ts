import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { FoldersService } from './folders.service.js';

const prisma = {
  folder: {
    findFirst: vi.fn<() => unknown>(),
    findMany: vi.fn<() => unknown>(),
    create: vi.fn<() => unknown>(),
    update: vi.fn<() => unknown>(),
    deleteMany: vi.fn<() => unknown>(),
  },
};

const USER = 'user-1';

async function buildService(): Promise<FoldersService> {
  const moduleRef = await Test.createTestingModule({
    providers: [FoldersService],
  })
    .useMocker((token) => (token === PrismaService ? prisma : undefined))
    .compile();
  return moduleRef.get(FoldersService);
}

beforeEach(() => {
  for (const fn of Object.values(prisma.folder)) fn.mockReset();
});

describe('FoldersService.create', () => {
  it('creates a root folder when no parent is given', async () => {
    prisma.folder.create.mockResolvedValue({ id: 'f1', name: 'Ideas', parentId: null });

    const service = await buildService();
    const result = await service.create(USER, { name: 'Ideas' });

    expect(result).toEqual({ id: 'f1', name: 'Ideas', parentId: null });
    expect(prisma.folder.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: { userId: USER, name: 'Ideas', parentId: null } }),
    );
  });

  it('rejects a parent that does not belong to the user', async () => {
    prisma.folder.findFirst.mockResolvedValue(null);
    const service = await buildService();

    await expect(service.create(USER, { name: 'Ideas', parentId: 'other' })).rejects.toThrow(
      BadRequestException,
    );
    expect(prisma.folder.create).not.toHaveBeenCalled();
  });
});

describe('FoldersService.update', () => {
  it('throws NotFoundException for a folder the user does not own', async () => {
    prisma.folder.findFirst.mockResolvedValue(null);
    const service = await buildService();

    await expect(service.update(USER, 'f1', { name: 'New' })).rejects.toThrow(NotFoundException);
  });

  it('rejects moving a folder into itself', async () => {
    prisma.folder.findFirst.mockResolvedValue({ id: 'f1' });
    const service = await buildService();

    await expect(service.update(USER, 'f1', { parentId: 'f1' })).rejects.toThrow(
      BadRequestException,
    );
    expect(prisma.folder.update).not.toHaveBeenCalled();
  });

  it('rejects moving a folder into one of its own descendants', async () => {
    // tree: f1 -> f2 -> f3
    prisma.folder.findFirst
      .mockResolvedValueOnce({ id: 'f1' }) // existence check for f1
      .mockResolvedValueOnce({ id: 'f3' }); // ownership check for target parent f3
    prisma.folder.findMany.mockResolvedValue([
      { id: 'f1', parentId: null },
      { id: 'f2', parentId: 'f1' },
      { id: 'f3', parentId: 'f2' },
    ]);

    const service = await buildService();

    await expect(service.update(USER, 'f1', { parentId: 'f3' })).rejects.toThrow(
      BadRequestException,
    );
    expect(prisma.folder.update).not.toHaveBeenCalled();
  });

  it('allows moving a folder into an unrelated folder', async () => {
    prisma.folder.findFirst.mockResolvedValueOnce({ id: 'f1' }).mockResolvedValueOnce({ id: 'f9' });
    prisma.folder.findMany.mockResolvedValue([
      { id: 'f1', parentId: null },
      { id: 'f9', parentId: null },
    ]);
    prisma.folder.update.mockResolvedValue({ id: 'f1', name: 'Ideas', parentId: 'f9' });

    const service = await buildService();
    const result = await service.update(USER, 'f1', { parentId: 'f9' });

    expect(result.parentId).toBe('f9');
  });

  it('allows renaming without touching the parent', async () => {
    prisma.folder.findFirst.mockResolvedValue({ id: 'f1' });
    prisma.folder.update.mockResolvedValue({ id: 'f1', name: 'Renamed', parentId: null });

    const service = await buildService();
    const result = await service.update(USER, 'f1', { name: 'Renamed' });

    expect(result.name).toBe('Renamed');
    expect(prisma.folder.findMany).not.toHaveBeenCalled();
  });

  it('allows moving a folder to the root', async () => {
    prisma.folder.findFirst.mockResolvedValue({ id: 'f1' });
    prisma.folder.update.mockResolvedValue({ id: 'f1', name: 'Ideas', parentId: null });

    const service = await buildService();
    await service.update(USER, 'f1', { parentId: null });

    expect(prisma.folder.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ parentId: null }) }),
    );
  });
});

describe('FoldersService.remove', () => {
  it('throws NotFoundException when nothing was deleted', async () => {
    prisma.folder.deleteMany.mockResolvedValue({ count: 0 });
    const service = await buildService();

    await expect(service.remove(USER, 'f1')).rejects.toThrow(NotFoundException);
  });

  it('succeeds when a row was deleted', async () => {
    prisma.folder.deleteMany.mockResolvedValue({ count: 1 });
    const service = await buildService();

    await expect(service.remove(USER, 'f1')).resolves.toBeUndefined();
    expect(prisma.folder.deleteMany).toHaveBeenCalledWith({ where: { id: 'f1', userId: USER } });
  });
});
