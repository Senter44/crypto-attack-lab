import { expect, test } from 'vitest';
import { bigIntToBytes, bytesToBigInt, bytesToHex, concat, hexToBytes } from '../src/lib/math/bytes.ts';

test('hex allows empty and mixed case and preserves leading zeros', () => {
  expect(bytesToHex(hexToBytes('00Ff01'))).toBe('00ff01');
  expect(hexToBytes('')).toEqual(new Uint8Array());
  for (const hex of ['a', '0x', ' 0', 'gg']) expect(() => hexToBytes(hex)).toThrow(TypeError);
});

test('unsigned integers use big endian and default to 32 bytes', () => {
  expect(bigIntToBytes(1n)).toHaveLength(32);
  expect(bigIntToBytes(258n, 3)).toEqual(Uint8Array.of(0, 1, 2));
  expect(bytesToBigInt(Uint8Array.of(255, 1))).toBe(65281n);
  expect(bytesToBigInt(new Uint8Array())).toBe(0n);
  expect(() => bigIntToBytes(-1n)).toThrow(RangeError);
  expect(() => bigIntToBytes(256n, 1)).toThrow(RangeError);
  expect(() => bigIntToBytes(0n, 0)).toThrow(RangeError);
  expect(() => bigIntToBytes(0n, 1.5)).toThrow(RangeError);
});

test('concat returns independent storage', () => {
  const input = Uint8Array.of(1, 2);
  const joined = concat(input, Uint8Array.of(3));
  input.fill(0);
  expect(joined).toEqual(Uint8Array.of(1, 2, 3));
  expect(concat()).toHaveLength(0);
});
