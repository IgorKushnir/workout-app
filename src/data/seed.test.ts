import { describe, expect, it } from 'vitest';
import { seed } from './seed';
import { validateAppData } from './validate';

describe('seed data', () => {
  // Catches a mistyped exercise id or a repeated one before it is deployed.
  it('is valid', () => {
    expect(validateAppData(seed)).toMatchObject({ ok: true });
  });
});
