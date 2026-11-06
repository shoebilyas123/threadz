import { describe, expect, it } from 'vitest';
import { isLocalUrl } from './is-local-url.js';

describe('isLocalUrl', () => {
  it.each([
    'http://localhost:11434',
    'http://127.0.0.1:11434',
    'http://[::1]:11434',
    'http://192.168.1.50:1234',
    'http://10.0.0.5:1234',
    'http://172.16.0.5:1234',
    'http://172.31.255.255:1234',
    'http://169.254.1.1:1234',
  ])('treats %s as local', (url) => {
    expect(isLocalUrl(url)).toBe(true);
  });

  it.each([
    'https://api.openai.com/v1',
    'https://api.anthropic.com',
    'https://172.32.0.5',
    'https://8.8.8.8',
  ])('treats %s as not local', (url) => {
    expect(isLocalUrl(url)).toBe(false);
  });

  it('returns false for an unparsable URL instead of throwing', () => {
    expect(isLocalUrl('not a url')).toBe(false);
  });
});
