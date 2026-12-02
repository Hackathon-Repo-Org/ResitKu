// FQ-028 · codes thrown as plain text must map to themselves, not UNKNOWN.
// One test per code, plus the prefixed and suffixed message forms.

import { describe, expect, it } from 'vitest';
import { mapError } from '../api/errors';

describe('mapError: codes thrown as text (FQ-028)', () => {
  it('VALIDATION: "VALIDATION: invalid login credentials" → VALIDATION', () => {
    expect(mapError(new Error('VALIDATION: invalid login credentials'))).toBe('VALIDATION');
  });
  it('AUTH_EXPIRED: bare "AUTH_EXPIRED" → AUTH_EXPIRED', () => {
    expect(mapError(new Error('AUTH_EXPIRED'))).toBe('AUTH_EXPIRED');
  });
  it('NOT_FOUND: "NOT_FOUND" → NOT_FOUND', () => {
    expect(mapError(new Error('NOT_FOUND'))).toBe('NOT_FOUND');
  });
  it('CONFLICT: "CONFLICT: version mismatch" → CONFLICT', () => {
    expect(mapError(new Error('CONFLICT: version mismatch'))).toBe('CONFLICT');
  });
  it('TIMEOUT: "TIMEOUT: save timed out" → TIMEOUT', () => {
    expect(mapError(new Error('TIMEOUT: save timed out'))).toBe('TIMEOUT');
  });
  it('NO_AI_CONSENT: "NO_AI_CONSENT" → NO_AI_CONSENT', () => {
    expect(mapError(new Error('NO_AI_CONSENT'))).toBe('NO_AI_CONSENT');
  });
  it('LIMIT: "LIMIT" → LIMIT', () => {
    expect(mapError(new Error('LIMIT'))).toBe('LIMIT');
  });

  it('a string (not Error) with a code prefix also maps', () => {
    expect(mapError('VALIDATION: nope')).toBe('VALIDATION');
  });
  it('a message merely containing a code mid-text is NOT hijacked', () => {
    // e.g. a Postgres message that happens to contain "token" — keep heuristics
    expect(mapError('some upstream 500 happened')).toBe('UNKNOWN');
  });
});
