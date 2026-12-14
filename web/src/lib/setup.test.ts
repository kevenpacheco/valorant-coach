import { describe, expect, it } from 'vitest';
import { ApiError } from './api.ts';
import { missingSetup, SETUP_FIELD, setupIssue } from './setup.ts';

const key = { configured: true, last4: '1234', updatedAt: '' } as const;
const account = { name: 'Nome', tag: 'TAG', region: 'br', platform: 'pc', verified: false, rank: null };

describe('setup', () => {
  it('recognises only the errors the settings can explain', () => {
    expect(setupIssue(new ApiError(409, 'henrik_missing_key'))).toBe('henrik_missing_key');
    expect(setupIssue(new ApiError(500, 'http_500'))).toBeUndefined();
    expect(setupIssue(new Error('x'))).toBeUndefined();
  });

  it('lists everything that is missing, not only what the API stopped at', () => {
    const empty = { riotAccount: null, apiKeys: { gemini: key, henrik: { configured: false } as const } };
    expect(missingSetup('riot_account_missing', empty)).toEqual(['riot_account_missing', 'henrik_missing_key']);
  });

  it('keeps the API reason when nothing is missing', () => {
    const full = { riotAccount: account, apiKeys: { gemini: key, henrik: key } };
    expect(missingSetup('henrik_invalid_key', full)).toEqual(['henrik_invalid_key']);
  });

  it('links each problem to the field that solves it', () => {
    expect(SETUP_FIELD.riot_account_not_found).toBe('riot-name');
    expect(SETUP_FIELD.henrik_invalid_key).toBe('key-henrik');
    expect(SETUP_FIELD.henrik_error).toBeNull();
  });
});
