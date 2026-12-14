import { expect, test } from 'vitest';
import {
  breakTinyRsa, decrypt, encrypt, factorPollardBrent, generateTinyKey, isProbablePrime,
  numberToText, textToNumber,
} from '../src/lib/attacks/tiny-rsa.ts';
import { seededRandom } from '../src/lib/random.ts';

function trialPrime(value: number): boolean {
  if (value < 2) return false;
  for (let i = 2; i * i <= value; i++) {
    if (value % i === 0) return false;
  }
  return true;
}

test('Miller–Rabin recognizes primes and rejects Carmichael numbers and strong pseudoprimes', () => {
  for (const n of [2n, 3n, 65537n, 2n ** 31n - 1n, 2n ** 61n - 1n]) {
    expect(isProbablePrime(n)).toBe(true);
  }
  for (const n of [-1n, 0n, 1n, 561n, 41041n, 825265n, 321197185n, 3215031751n, 3825123056546413051n]) {
    expect(isProbablePrime(n)).toBe(false);
  }
  expect(() => isProbablePrime(2n ** 80n)).toThrow(RangeError);
});

test('Miller–Rabin rejects a composite that passes the first twelve prime bases', () => {
  const composite = 318665857834031151167461n;
  expect(composite).toBe(399165290221n * 798330580441n);
  expect(isProbablePrime(composite)).toBe(false);
});

test('primality agrees with trial division through 5000 inclusive', () => {
  for (let n = 0; n <= 5000; n++) expect(isProbablePrime(BigInt(n))).toBe(trialPrime(n));
});

test.each([32, 48, 64])('40 seeded keys at %i bits meet every key invariant', bits => {
  const random = seededRandom('key checks ' + bits);
  for (let i = 0; i < 40; i++) {
    const key = generateTinyKey(bits, random);
    const { p, q, n, d } = key.privateKey;
    expect(Object.isFrozen(key)).toBe(true);
    expect(Object.isFrozen(key.publicKey)).toBe(true);
    expect(Object.isFrozen(key.privateKey)).toBe(true);
    expect(key.publicKey).toEqual({ n, e: 65537n });
    expect(n).toBe(p * q);
    expect(n.toString(2)).toHaveLength(bits);
    expect(p).not.toBe(q);
    for (const prime of [p, q]) {
      expect(isProbablePrime(prime)).toBe(true);
      expect(prime >> BigInt(bits / 2 - 2)).toBe(3n);
    }
    expect((key.publicKey.e * d) % ((p - 1n) * (q - 1n))).toBe(1n);
  }
});

test('64-bit RSA round trips PIN4821 and the endpoints', () => {
  const key = generateTinyKey(64, seededRandom('PIN'));
  const message = textToNumber('PIN4821');
  expect(message).toBe(0x50494e34383231n);
  const cipher = encrypt(message, key.publicKey);
  expect(numberToText(decrypt(cipher, key.privateKey))).toBe('PIN4821');
  for (const m of [0n, key.publicKey.n - 1n, key.privateKey.p]) {
    expect(decrypt(encrypt(m, key.publicKey), key.privateKey)).toBe(m);
  }
});

test('UTF-8 preserves a BOM and embedded zeros and rejects lossy encodings', () => {
  for (const text of ['', '🌱', 'A\0B', '\uFEFFtext', 'ไทย']) {
    expect(numberToText(textToNumber(text))).toBe(text);
  }
  expect(() => numberToText(0xc080n)).toThrow(TypeError);
  expect(() => numberToText(-1n)).toThrow(RangeError);
  expect(() => textToNumber('\0abc')).toThrow(RangeError);
  expect(() => textToNumber('\ud800')).toThrow(TypeError);
});

test.each([32, 48, 64])('recovers 20 seeded messages and private keys at %i bits', bits => {
  const random = seededRandom('tiny RSA recovery ' + bits);
  for (let i = 0; i < 20; i++) {
    const { privateKey, publicKey } = generateTinyKey(bits, random);
    const message = textToNumber('M' + i);
    const ciphertext = encrypt(message, publicKey);
    const result = breakTinyRsa(publicKey, ciphertext, random, 2_000_000);
    expect(Object.isFrozen(result)).toBe(true);
    if (!result.ok) throw new RangeError(result.reason);
    expect(result.message).toBe(message);
    expect(result.p <= result.q).toBe(true);
    expect(result.p * result.q).toBe(publicKey.n);
    expect(result.phi).toBe((privateKey.p - 1n) * (privateKey.q - 1n));
    expect(result.d).toBe(privateKey.d);
    expect(result.iterations).toBeGreaterThan(0);
    expect(result.iterations).toBeLessThanOrEqual(2_000_000);
  }
});

test('a short budget stops exactly at 50 iterations for an 80-bit key', () => {
  const random = seededRandom('limited');
  const { publicKey } = generateTinyKey(80, random);
  expect(breakTinyRsa(publicKey, 1n, random, 50)).toEqual({ ok: false, reason: 'budget', iterations: 50 });
});

test('even, prime and exhausted inputs terminate immediately', () => {
  const random = seededRandom('bounds');
  expect(factorPollardBrent(14n, random, 0)).toEqual({ ok: true, p: 2n, q: 7n, iterations: 0 });
  for (const prime of [2n, 65537n]) {
    expect(factorPollardBrent(prime, random, 10)).toEqual({ ok: false, reason: 'prime', iterations: 0 });
  }
  for (const limit of [0, 1, 2, 3, 7, 33]) {
    expect(factorPollardBrent(1000003n * 1000033n, random, limit))
      .toEqual({ ok: false, reason: 'budget', iterations: limit });
  }
});

test('small odd composites including squares yield proper factors within budget', () => {
  const random = seededRandom('small factors');
  for (let n = 9; n < 400; n += 2) {
    if (trialPrime(n)) continue;
    const result = factorPollardBrent(BigInt(n), random, 1000);
    if (!result.ok) throw new RangeError(result.reason);
    expect(result.p).toBeGreaterThan(1n);
    expect(result.p * result.q).toBe(BigInt(n));
    expect(result.p <= result.q).toBe(true);
  }
});

test('rejects invalid sizes, integer representatives, factors and budgets', () => {
  const random = seededRandom('errors');
  for (const bits of [23, 25, 82, 32.5, NaN]) expect(() => generateTinyKey(bits, random)).toThrow(RangeError);
  const { publicKey, privateKey } = generateTinyKey(24, random);
  for (const bad of [-1n, publicKey.n]) {
    expect(() => encrypt(bad, publicKey)).toThrow(RangeError);
    expect(() => decrypt(bad, privateKey)).toThrow(RangeError);
  }
  for (const limit of [-1, 1.5, Infinity]) {
    expect(() => factorPollardBrent(91n, random, limit)).toThrow(RangeError);
  }
  for (const n of [1n, 2n ** 80n]) expect(() => factorPollardBrent(n, random, 10)).toThrow(RangeError);
  for (const n of [49n, 30n]) {
    expect(() => breakTinyRsa({ n, e: 65537n }, 1n, random, 500)).toThrow(RangeError);
  }
  expect(() => generateTinyKey(24, count => new Uint8Array(count))).toThrow(RangeError);
});
