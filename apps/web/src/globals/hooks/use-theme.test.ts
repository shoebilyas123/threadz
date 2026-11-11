import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { THEME_STORAGE_KEY } from '../constants/theme';
import { useTheme } from './use-theme';

afterEach(() => {
  document.documentElement.classList.remove('dark');
  localStorage.removeItem(THEME_STORAGE_KEY);
});

describe('useTheme', () => {
  it('defaults to light when the html element has no dark class', () => {
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe('light');
  });

  it('reads an already-applied dark class', () => {
    document.documentElement.classList.add('dark');
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe('dark');
  });

  it('toggles the dark class and persists the choice', async () => {
    const { result } = renderHook(() => useTheme());

    await act(async () => {
      result.current.toggleTheme();
      await Promise.resolve();
    });

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(result.current.theme).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    await act(async () => {
      result.current.toggleTheme();
      await Promise.resolve();
    });

    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(result.current.theme).toBe('light');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });
});
