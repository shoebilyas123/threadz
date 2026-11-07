import { describe, expect, it } from 'vitest';
import type { Tree } from '../types/tree';
import {
  buildTree,
  folderChildren,
  folderDescendantIds,
  folderPath,
  recentlyUsed,
  targetFolderId,
} from './build-tree';

const sampleTree: Tree = {
  folders: [
    { id: 'f-research', name: 'Research', parentId: null, updatedAt: '2026-01-01T00:00:00Z' },
    { id: 'f-drafts', name: 'Drafts', parentId: null, updatedAt: '2026-01-05T00:00:00Z' },
    { id: 'f-papers', name: 'Papers', parentId: 'f-research', updatedAt: '2026-01-02T00:00:00Z' },
    { id: 'f-2026', name: '2026', parentId: 'f-papers', updatedAt: '2026-01-03T00:00:00Z' },
  ],
  notes: [
    {
      id: 'n-b',
      name: 'Beta note',
      folderId: 'f-research',
      updatedAt: '2026-01-04T00:00:00Z',
      size: 20,
    },
    {
      id: 'n-a',
      name: 'Alpha note',
      folderId: 'f-research',
      updatedAt: '2026-01-06T00:00:00Z',
      size: 10,
    },
    {
      id: 'n-nested',
      name: 'Nested note',
      folderId: 'f-2026',
      updatedAt: '2026-01-07T00:00:00Z',
      size: 30,
    },
    { id: 'n-root', name: 'Root note', folderId: null, updatedAt: '2026-01-08T00:00:00Z', size: 5 },
  ],
};

describe('buildTree', () => {
  it('sorts root items with folders first (A-Z), then root notes (A-Z)', () => {
    const tree = buildTree(sampleTree);
    expect(tree.map((item) => item.name)).toEqual(['Drafts', 'Research', 'Root note']);
    expect(tree.map((item) => item.kind)).toEqual(['folder', 'folder', 'note']);
  });

  it("sorts a folder's children: subfolders then notes, each A-Z", () => {
    const tree = buildTree(sampleTree);
    const research = tree.find((item) => item.id === 'f-research');
    expect(research?.kind).toBe('folder');
    if (research?.kind !== 'folder') throw new Error('expected a folder');

    expect(research.children.map((item) => item.name)).toEqual([
      'Papers',
      'Alpha note',
      'Beta note',
    ]);
  });

  it('nests folders recursively', () => {
    const tree = buildTree(sampleTree);
    const research = tree.find((item) => item.id === 'f-research');
    const papers =
      research?.kind === 'folder'
        ? research.children.find((item) => item.id === 'f-papers')
        : undefined;
    expect(papers?.kind).toBe('folder');
    if (papers?.kind !== 'folder') throw new Error('expected a folder');

    expect(papers.children.map((item) => item.name)).toEqual(['2026']);
  });

  it('is case-insensitive when sorting', () => {
    const tree = buildTree({
      folders: [
        { id: '1', name: 'banana', parentId: null, updatedAt: '2026-01-01T00:00:00Z' },
        { id: '2', name: 'Apple', parentId: null, updatedAt: '2026-01-01T00:00:00Z' },
      ],
      notes: [],
    });
    expect(tree.map((item) => item.name)).toEqual(['Apple', 'banana']);
  });
});

describe('folderDescendantIds', () => {
  it('collects every folder below the root, not the root itself', () => {
    const ids = folderDescendantIds(sampleTree.folders, 'f-research');
    expect(ids).toEqual(new Set(['f-papers', 'f-2026']));
  });

  it('returns an empty set for a leaf folder', () => {
    expect(folderDescendantIds(sampleTree.folders, 'f-2026')).toEqual(new Set());
  });

  it('returns an empty set for an unrelated folder', () => {
    expect(folderDescendantIds(sampleTree.folders, 'f-drafts')).toEqual(new Set());
  });
});

describe('targetFolderId', () => {
  it('returns null when nothing is selected', () => {
    expect(targetFolderId(sampleTree, null)).toBeNull();
  });

  it('returns the folder itself when a folder is selected', () => {
    expect(targetFolderId(sampleTree, { type: 'folder', id: 'f-papers' })).toBe('f-papers');
  });

  it("returns a selected note's folder", () => {
    expect(targetFolderId(sampleTree, { type: 'note', id: 'n-nested' })).toBe('f-2026');
  });

  it('returns null for a note id that no longer exists', () => {
    expect(targetFolderId(sampleTree, { type: 'note', id: 'missing' })).toBeNull();
  });

  it('returns null for a selected root-level note', () => {
    expect(targetFolderId(sampleTree, { type: 'note', id: 'n-root' })).toBeNull();
  });
});

describe('folderChildren', () => {
  it('lists only the root-level folders and notes, one level deep', () => {
    const items = folderChildren(sampleTree, null);
    expect(items.map((item) => item.name)).toEqual(['Drafts', 'Research', 'Root note']);
    expect(items.map((item) => item.kind)).toEqual(['folder', 'folder', 'note']);
  });

  it("lists a folder's direct children without recursing further", () => {
    const items = folderChildren(sampleTree, 'f-research');
    expect(items.map((item) => item.name)).toEqual(['Papers', 'Alpha note', 'Beta note']);
  });

  it('carries size through for notes', () => {
    const items = folderChildren(sampleTree, 'f-research');
    const alpha = items.find((item) => item.id === 'n-a');
    expect(alpha?.kind === 'note' && alpha.size).toBe(10);
  });
});

describe('folderPath', () => {
  it('returns an empty path at the root', () => {
    expect(folderPath(sampleTree.folders, null)).toEqual([]);
  });

  it('returns a single-element path for a root-level folder', () => {
    expect(folderPath(sampleTree.folders, 'f-research').map((f) => f.id)).toEqual(['f-research']);
  });

  it('walks the full parent chain, root-first', () => {
    expect(folderPath(sampleTree.folders, 'f-2026').map((f) => f.id)).toEqual([
      'f-research',
      'f-papers',
      'f-2026',
    ]);
  });
});

describe('recentlyUsed', () => {
  it('returns items newest-first across folders and notes', () => {
    const items = recentlyUsed(sampleTree, 3);
    expect(items.map((item) => item.id)).toEqual(['n-root', 'n-nested', 'n-a']);
  });

  it('respects the limit', () => {
    expect(recentlyUsed(sampleTree, 1)).toHaveLength(1);
  });
});
