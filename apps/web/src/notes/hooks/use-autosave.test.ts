import { api } from '@/globals';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as notesApi from '../api/notes';
import { useAutosave } from './use-autosave';

vi.mock('../api/notes', async () => {
  const actual = await vi.importActual<typeof notesApi>('../api/notes');
  return { ...actual, updateNote: vi.fn<typeof notesApi.updateNote>() };
});

const updateNote = vi.mocked(notesApi.updateNote);

beforeEach(() => {
  updateNote.mockReset();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useAutosave', () => {
  it('does not save before the debounce elapses', () => {
    renderHook(() => useAutosave({ noteId: 'n1', initialVersion: 1, initialContent: '' }));
    expect(updateNote).not.toHaveBeenCalled();
  });

  it('saves the latest content once the debounce elapses, sending the known version', async () => {
    updateNote.mockResolvedValue({ id: 'n1', name: 'Note', folderId: 'f1', version: 2 });
    const { result } = renderHook(() =>
      useAutosave({ noteId: 'n1', initialVersion: 1, initialContent: '' }),
    );

    act(() => result.current.scheduleSave('# Hello'));
    await act(() => vi.runAllTimersAsync());

    expect(updateNote).toHaveBeenCalledWith('n1', { version: 1, content: '# Hello' });
    expect(result.current.version).toBe(2);
    expect(result.current.status).toBe('saved');
  });

  it('coalesces rapid edits into a single save', async () => {
    updateNote.mockResolvedValue({ id: 'n1', name: 'Note', folderId: 'f1', version: 2 });
    const { result } = renderHook(() =>
      useAutosave({ noteId: 'n1', initialVersion: 1, initialContent: '' }),
    );

    act(() => result.current.scheduleSave('a'));
    act(() => vi.advanceTimersByTime(500));
    act(() => result.current.scheduleSave('ab'));
    act(() => vi.advanceTimersByTime(500));
    act(() => result.current.scheduleSave('abc'));
    await act(() => vi.runAllTimersAsync());

    expect(updateNote).toHaveBeenCalledTimes(1);
    expect(updateNote).toHaveBeenCalledWith('n1', { version: 1, content: 'abc' });
  });

  it('does not save content that matches what was already saved', async () => {
    const { result } = renderHook(() =>
      useAutosave({ noteId: 'n1', initialVersion: 1, initialContent: 'same' }),
    );

    act(() => result.current.scheduleSave('same'));
    await act(() => vi.runAllTimersAsync());

    expect(updateNote).not.toHaveBeenCalled();
  });

  it('enters a conflict state on 409 and stops retrying until resolved', async () => {
    updateNote.mockRejectedValue(new api.ApiError(409, 'This note changed elsewhere'));
    const { result } = renderHook(() =>
      useAutosave({ noteId: 'n1', initialVersion: 1, initialContent: '' }),
    );

    act(() => result.current.scheduleSave('conflicting edit'));
    await act(() => vi.runAllTimersAsync());

    expect(result.current.status).toBe('conflict');

    updateNote.mockClear();
    act(() => result.current.scheduleSave('more typing while conflicted'));
    await act(() => vi.runAllTimersAsync());
    expect(updateNote).not.toHaveBeenCalled();
  });

  it('resumes saving after applyServerSnapshot clears a conflict', async () => {
    updateNote.mockRejectedValueOnce(new api.ApiError(409, 'This note changed elsewhere'));
    const { result } = renderHook(() =>
      useAutosave({ noteId: 'n1', initialVersion: 1, initialContent: '' }),
    );

    act(() => result.current.scheduleSave('first attempt'));
    await act(() => vi.runAllTimersAsync());
    expect(result.current.status).toBe('conflict');

    act(() => result.current.applyServerSnapshot(5, 'fresh from server'));
    expect(result.current.status).toBe('idle');
    expect(result.current.version).toBe(5);

    updateNote.mockResolvedValue({ id: 'n1', name: 'Note', folderId: 'f1', version: 6 });
    act(() => result.current.scheduleSave('fresh from server, edited again'));
    await act(() => vi.runAllTimersAsync());

    expect(updateNote).toHaveBeenCalledWith('n1', {
      version: 5,
      content: 'fresh from server, edited again',
    });
    expect(result.current.status).toBe('saved');
  });

  it('sets an error status on a non-conflict failure, without entering conflict mode', async () => {
    updateNote.mockRejectedValue(new api.ApiError(500, 'Something went wrong'));
    const { result } = renderHook(() =>
      useAutosave({ noteId: 'n1', initialVersion: 1, initialContent: '' }),
    );

    act(() => result.current.scheduleSave('edit'));
    await act(() => vi.runAllTimersAsync());

    expect(result.current.status).toBe('error');
  });

  it('renameNote moves the version baseline without touching pending content', async () => {
    updateNote.mockResolvedValue({ id: 'n1', name: 'Renamed', folderId: 'f1', version: 7 });
    const { result } = renderHook(() =>
      useAutosave({ noteId: 'n1', initialVersion: 1, initialContent: '' }),
    );

    act(() => result.current.scheduleSave('typed but not saved yet'));
    await act(() => result.current.renameNote('Renamed'));

    expect(updateNote).toHaveBeenCalledWith('n1', { name: 'Renamed' });
    expect(result.current.version).toBe(7);

    updateNote.mockClear();
    updateNote.mockResolvedValue({ id: 'n1', name: 'Renamed', folderId: 'f1', version: 8 });
    await act(() => vi.runAllTimersAsync());

    expect(updateNote).toHaveBeenCalledWith('n1', {
      version: 7,
      content: 'typed but not saved yet',
    });
  });

  it('flushes a pending save immediately on unmount', async () => {
    updateNote.mockResolvedValue({ id: 'n1', name: 'Note', folderId: 'f1', version: 2 });
    const { result, unmount } = renderHook(() =>
      useAutosave({ noteId: 'n1', initialVersion: 1, initialContent: '' }),
    );

    act(() => result.current.scheduleSave('about to leave'));
    unmount();
    await act(() => vi.runAllTimersAsync());

    expect(updateNote).toHaveBeenCalledWith('n1', { version: 1, content: 'about to leave' });
  });
});
