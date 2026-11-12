import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiRequest } from './http';

const fetchMock = vi.fn<typeof fetch>();

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function emptyResponse(status: number): Response {
  return new Response(null, { status });
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('apiRequest', () => {
  it('prefixes /api and sends cookies', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { ok: true }));

    await apiRequest('/me');

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/me',
      expect.objectContaining({ credentials: 'include' }),
    );
  });

  it('returns undefined for 204', async () => {
    fetchMock.mockResolvedValueOnce(emptyResponse(204));
    await expect(apiRequest('/auth/logout', { method: 'POST' })).resolves.toBeUndefined();
  });

  it('throws an ApiError carrying the status and server message', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(409, { message: 'That name is already taken' }));

    const error = await apiRequest('/folders').catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(409);
    expect((error as ApiError).message).toBe('That name is already taken');
  });

  it('exposes the machine-readable error code when the server sends one', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(503, { message: 'Down', code: 'REVIEW_UNAVAILABLE' }),
    );

    const error = await apiRequest('/reviews').catch((caught: unknown) => caught);

    expect((error as ApiError).code).toBe('REVIEW_UNAVAILABLE');
  });

  it('refreshes once on 401 and replays the request', async () => {
    fetchMock
      .mockResolvedValueOnce(emptyResponse(401))
      .mockResolvedValueOnce(jsonResponse(200, { userId: 'u1' }))
      .mockResolvedValueOnce(jsonResponse(200, { id: 'u1' }));

    await expect(apiRequest<{ id: string }>('/me')).resolves.toEqual({ id: 'u1' });

    expect(fetchMock.mock.calls.map((call) => call[0])).toEqual([
      '/api/me',
      '/api/auth/refresh',
      '/api/me',
    ]);
  });

  it('gives up when the refresh itself fails', async () => {
    fetchMock.mockResolvedValueOnce(emptyResponse(401)).mockResolvedValueOnce(emptyResponse(401));

    const error = await apiRequest('/me').catch((caught: unknown) => caught);

    expect((error as ApiError).status).toBe(401);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('does not try to refresh a failed sign-in', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(401, { message: 'Could not verify' }));

    await expect(apiRequest('/auth/google', { method: 'POST' })).rejects.toBeInstanceOf(ApiError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('shares one refresh between requests that race', async () => {
    fetchMock.mockImplementation((input) => {
      const url = String(input);
      if (url === '/api/auth/refresh') return Promise.resolve(jsonResponse(200, { userId: 'u1' }));
      const seen = fetchMock.mock.calls.filter((call) => String(call[0]) === url).length;
      return Promise.resolve(seen > 1 ? jsonResponse(200, { ok: true }) : emptyResponse(401));
    });

    await Promise.all([apiRequest('/a'), apiRequest('/b')]);

    const refreshes = fetchMock.mock.calls.filter((call) => call[0] === '/api/auth/refresh');
    expect(refreshes).toHaveLength(1);
  });
});
