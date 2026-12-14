import { expect, test } from 'vitest';
import { mod, modInverse, modPow, N, P } from '../src/lib/math/field.ts';

test('field and group moduli are distinct', () => {
  expect(P).toBe(2n ** 256n - 2n ** 32n - 977n);
  expect(N).toBe(115792089237316195423570985008687907852837564279074904382605163141518161494337n);
});

test('mod returns canonical residues', () => {
  expect(mod(-1n, N)).toBe(N - 1n);
  expect(mod(16n, 5n)).toBe(1n);
  expect(() => mod(1n, 0n)).toThrow(RangeError);
});

test('inverse supports negative values and rejects non-units', () => {
  expect(modInverse(-3n, 11n)).toBe(7n);
  expect(mod(17n * modInverse(17n, P), P)).toBe(1n);
  expect(() => modInverse(2n, 6n)).toThrow(RangeError);
  expect(() => modInverse(1n, 1n)).toThrow(RangeError);
});

test('powers agree with direct exponentiation including exponent zero', () => {
  expect(modPow(-7n, 13n, 17n)).toBe(mod((-7n) ** 13n, 17n));
  expect(modPow(2n, 0n, 1n)).toBe(0n);
  expect(() => modPow(1n, -1n, 7n)).toThrow(RangeError);
});
