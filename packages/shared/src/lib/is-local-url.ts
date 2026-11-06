const PRIVATE_IPV4_PATTERNS = [
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^169\.254\./,
];

/**
 * Decides whether a URL points at the caller's own machine or local network, rather than a
 * public host. Used to route BYO LLM calls: local endpoints run in the browser (the server has
 * no path to the user's own machine), everything else goes through the server.
 * @param urlString The configured BYO base URL.
 * @returns True when the URL targets localhost, a loopback address, or a private LAN range.
 */
export function isLocalUrl(urlString: string): boolean {
  let hostname: string;
  try {
    // IPv6 hosts keep their brackets in URL#hostname (e.g. "[::1]").
    hostname = new URL(urlString).hostname.toLowerCase().replace(/^\[|\]$/g, '');
  } catch {
    return false;
  }

  if (hostname === 'localhost' || hostname === '::1') return true;
  return PRIVATE_IPV4_PATTERNS.some((pattern) => pattern.test(hostname));
}
