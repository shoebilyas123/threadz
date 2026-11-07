import { describe, expect, it } from 'vitest';
import { formatSize } from './format-size';

describe('formatSize', () => {
  it('formats bytes under 1 KB as whole bytes', () => {
    expect(formatSize(512)).toBe('512 B');
  });

  it('formats kilobytes to one decimal place', () => {
    expect(formatSize(1536)).toBe('1.5 KB');
  });

  it('formats megabytes', () => {
    expect(formatSize(1024 * 1024 * 2.5)).toBe('2.5 MB');
  });

  it('caps at GB for very large sizes', () => {
    expect(formatSize(1024 * 1024 * 1024 * 3)).toBe('3.0 GB');
  });
});
