import { createHash } from 'node:crypto';
import { expect, test, vi } from 'vitest';
import { browserRandom, randomBelow, seededRandom } from '../src/lib/random.ts';

test('browser source fills fresh bytes, including across the Web Crypto quota', () => {
  const fill = vi.spyOn(globalThis.crypto, 'getRandomValues').mockImplementation(bytes => {
    if (!(bytes instanceof Uint8Array)) throw new TypeError('Expected bytes');
    return bytes.fill(23);
  });
  try {
    const result = browserRandom(65537);
    expect(result.every(value => value === 23)).toBe(true);
    expect(fill).toHaveBeenCalledTimes(2);
    expect(browserRandom(0)).toHaveLength(0);
  } finally {
    fill.mockRestore();
  }
});

test('seeded bytes form a continuous stream of UTF-8 seed and big-endian counters from zero', () => {
  const seed = 'demo🌻';
  const random = seededRandom(seed);
  const blocks = [0, 1, 2].map(i =>
    createHash('sha256').update(seed).update(Uint8Array.of(0, 0, 0, i)).digest());
  const expected = Buffer.concat(blocks).subarray(0, 69);
  expect(Buffer.concat([random(0), random(3), random(66)])).toEqual(expected);
  expect(seededRandom(seed)(69)).toEqual(new Uint8Array(expected));
});

test('randomBelow masks excess bits, rejects out-of-range draws and handles one', () => {
  const random = vi.fn().mockReturnValueOnce(Uint8Array.of(255)).mockReturnValue(Uint8Array.of(252));
  expect(randomBelow(5n, random)).toBe(4n);
  expect(random).toHaveBeenCalledTimes(2);
  expect(randomBelow(1n, random)).toBe(0n);
  expect(randomBelow(256n, random)).toBe(252n);
});

test('invalid bounds, byte counts and broken sources fail loudly', () => {
  const random = seededRandom('invalid');
  for (const max of [-1n, 0n]) expect(() => randomBelow(max, random)).toThrow(RangeError);
  for (const count of [-1, 1.5, NaN]) {
    expect(() => random(count)).toThrow(RangeError);
    expect(() => browserRandom(count)).toThrow(RangeError);
  }
  expect(() => randomBelow(3n, () => new Uint8Array())).toThrow(RangeError);
  expect(() => randomBelow(3n, () => Uint8Array.of(255))).toThrow(RangeError);
});
