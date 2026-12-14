import { expect, test } from 'vitest';
import { PAGE_PBKDF2_ITERATIONS, PAGE_RSA_BITS, RSA_SIZE_LADDER } from '../src/lib/config.ts';

test('page values match the brief and F9', () => {
  expect(PAGE_RSA_BITS).toBe(64);
  expect(RSA_SIZE_LADDER).toEqual([32, 40, 48, 56, 64, 72, 80]);
  expect(Object.isFrozen(RSA_SIZE_LADDER)).toBe(true);
  expect(PAGE_PBKDF2_ITERATIONS).toBe(600_000);
});
