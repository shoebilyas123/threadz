import { beforeEach, describe, expect, it, vi } from 'vitest';
import { assertPublicHttpsUrl } from './ssrf-guard.js';

const { mockLookup } = vi.hoisted(() => ({
  mockLookup: vi.fn<() => Promise<{ address: string; family: number }[]>>(),
}));
vi.mock('node:dns/promises', () => ({ lookup: mockLookup }));

beforeEach(() => {
  mockLookup.mockReset();
});

describe('assertPublicHttpsUrl', () => {
  it('allows an https host resolving to a public address', async () => {
    mockLookup.mockResolvedValue([{ address: '8.8.8.8', family: 4 }]);
    await expect(assertPublicHttpsUrl('https://api.example.com')).resolves.toBeUndefined();
  });

  it('rejects a non-https URL', async () => {
    await expect(assertPublicHttpsUrl('http://api.example.com')).rejects.toThrow(/https/);
    expect(mockLookup).not.toHaveBeenCalled();
  });

  it('rejects a local hostname before any DNS lookup', async () => {
    await expect(assertPublicHttpsUrl('https://localhost:11434')).rejects.toThrow(/local/i);
    expect(mockLookup).not.toHaveBeenCalled();
  });

  it('rejects when the hostname resolves to a private IPv4 address', async () => {
    mockLookup.mockResolvedValue([{ address: '10.0.0.5', family: 4 }]);
    await expect(assertPublicHttpsUrl('https://sneaky.example.com')).rejects.toThrow(
      /not reachable/,
    );
  });

  it('rejects when the hostname resolves to a loopback IPv6 address', async () => {
    mockLookup.mockResolvedValue([{ address: '::1', family: 6 }]);
    await expect(assertPublicHttpsUrl('https://sneaky.example.com')).rejects.toThrow(
      /not reachable/,
    );
  });

  it('rejects when any of several resolved addresses is private', async () => {
    mockLookup.mockResolvedValue([
      { address: '8.8.8.8', family: 4 },
      { address: '192.168.1.1', family: 4 },
    ]);
    await expect(assertPublicHttpsUrl('https://multi.example.com')).rejects.toThrow(
      /not reachable/,
    );
  });
});
