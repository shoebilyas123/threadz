import { api } from '@/globals';
import { describe, expect, it } from 'vitest';
import { describeReviewError } from './review-error-message';

describe('describeReviewError', () => {
  it('flags a not-configured server as permanent', () => {
    const error = new api.ApiError(503, 'x', 'REVIEW_NOT_CONFIGURED');
    expect(describeReviewError(error, 'generic')).toEqual({
      message: "AI review isn't set up on this server yet",
      permanent: true,
    });
  });

  it('treats an unavailable model as temporary', () => {
    const error = new api.ApiError(503, 'x', 'REVIEW_UNAVAILABLE');
    expect(describeReviewError(error, 'generic')).toEqual({
      message: 'AI review is temporarily unavailable, try again shortly',
      permanent: false,
    });
  });

  it('reports an unreachable API when fetch itself fails', () => {
    expect(describeReviewError(new TypeError('Failed to fetch'), 'generic')).toEqual({
      message: "Can't reach the server, check your connection",
      permanent: false,
    });
  });

  it('uses the fallback copy for anything else', () => {
    expect(describeReviewError(new api.ApiError(500, 'boom'), 'generic')).toEqual({
      message: 'generic',
      permanent: false,
    });
    expect(describeReviewError(new Error('x'), 'generic').message).toBe('generic');
  });
});
