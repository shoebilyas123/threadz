import { lookup } from 'node:dns/promises';
import { isLocalUrl } from '@brainstormer/shared';
import { BadRequestException } from '@nestjs/common';

const PRIVATE_IPV4 = [
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^169\.254\./,
];

function isPrivateAddress(address: string, family: number): boolean {
  if (family === 4) return PRIVATE_IPV4.some((pattern) => pattern.test(address));
  const lower = address.toLowerCase();
  return (
    lower === '::1' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80')
  );
}

/**
 * Guards an outbound BYO cloud LLM call against SSRF: only https is allowed, and the hostname
 * must not resolve to a loopback, private, or link-local address. Local endpoints (localhost,
 * LAN) are rejected here on purpose - those are meant to be called from the user's own browser
 * via `isLocalUrl`, never dialed by the server.
 * @param urlString The configured BYO base URL.
 * @throws BadRequestException when the URL is unsafe to call from the server.
 */
export async function assertPublicHttpsUrl(urlString: string): Promise<void> {
  const url = new URL(urlString);
  if (url.protocol !== 'https:') {
    throw new BadRequestException('The BYO base URL must use https');
  }
  if (isLocalUrl(urlString)) {
    throw new BadRequestException('A local or private host cannot be called from the server');
  }

  const addresses = await lookup(url.hostname, { all: true });
  if (addresses.length === 0 || addresses.some((a) => isPrivateAddress(a.address, a.family))) {
    throw new BadRequestException('That host is not reachable');
  }
}
