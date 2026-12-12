import { describe, expect, it } from 'vitest';
import { format, t, tDynamic } from './index.ts';

describe('i18n', () => {
  it('fills params, joins lists and marks missing values', () => {
    expect(format('{a} e {b}', { a: 1, b: ['x', 'y'] })).toBe('1 e x, y');
    expect(format('{rr} RR', { rr: null })).toBe('— RR');
  });

  it('translates known keys', () => {
    expect(t('nav.home')).toBe('Início');
    expect(t('auth.passwordHint', { min: 8 })).toBe('Mínimo de 8 caracteres.');
  });

  it('returns undefined for unknown API codes', () => {
    expect(tDynamic('errors.signup_closed')).toMatch(/fechado/);
    expect(tDynamic('errors.something_new')).toBeUndefined();
  });
});
