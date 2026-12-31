import { describe, expect, it } from 'vitest';
import { asUtc } from './utc.interceptor';

describe('asUtc', () => {
  it('marks server times as UTC and leaves other text alone', () => {
    expect(asUtc([{ createdAt: '2026-12-31T13:34:04.12', visitDate: '2027-01-05' }]))
      .toEqual([{ createdAt: '2026-12-31T13:34:04.12Z', visitDate: '2027-01-05' }]);
    expect(new Date(asUtc('2026-12-31T13:34:04')).toISOString()).toBe('2026-12-31T13:34:04.000Z');
  });
});
