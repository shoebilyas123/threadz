import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useLayoutTier } from './use-layout-tier';

function resizeTo(width: number): void {
  Object.defineProperty(window, 'innerWidth', { value: width, configurable: true });
  act(() => {
    window.dispatchEvent(new Event('resize'));
  });
}

afterEach(() => {
  resizeTo(1024);
});

describe('useLayoutTier', () => {
  it('reports the tier for the current width', () => {
    resizeTo(1440);
    const { result } = renderHook(() => useLayoutTier());
    expect(result.current).toBe('desktop');
  });

  it('updates when the viewport crosses a breakpoint', () => {
    resizeTo(1440);
    const { result } = renderHook(() => useLayoutTier());

    resizeTo(900);
    expect(result.current).toBe('tablet');

    resizeTo(375);
    expect(result.current).toBe('phone');
  });
});
