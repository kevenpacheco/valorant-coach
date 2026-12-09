import { describe, expect, it } from 'vitest';
import { decrypt, encrypt, generateSecretKey, parseSecretKey, sha256 } from './crypto.ts';

const key = parseSecretKey(generateSecretKey());

describe('crypto', () => {
  it('encrypts and decrypts back to the original value', () => {
    const secret = 'AIzaSy-example-key-1234';
    const payload = encrypt(secret, key);
    expect(payload).not.toContain(secret);
    expect(decrypt(payload, key)).toBe(secret);
  });

  it('uses a new IV each time', () => {
    expect(encrypt('same', key)).not.toBe(encrypt('same', key));
  });

  it('refuses a tampered value or the wrong key', () => {
    const payload = encrypt('secret', key);
    const [iv, tag, data] = payload.split('.');
    const flipped = Buffer.from(data!, 'base64url');
    flipped[0]! ^= 1;
    expect(() => decrypt([iv, tag, flipped.toString('base64url')].join('.'), key)).toThrow();
    expect(() => decrypt(payload, parseSecretKey(generateSecretKey()))).toThrow();
  });

  it('rejects a secret key that is not 32 bytes', () => {
    expect(() => parseSecretKey(Buffer.alloc(16).toString('base64'))).toThrow(/32 bytes/);
  });

  it('hashes deterministically', () => {
    expect(sha256('a')).toBe(sha256('a'));
    expect(sha256('a')).toHaveLength(64);
  });
});
