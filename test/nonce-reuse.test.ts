import { expect, test } from 'vitest';
import {
  recoverKeyFromNonceReuse, signDeterministic, signWithNonce, verifySignature,
  type Signature,
} from '../src/lib/attacks/nonce-reuse.ts';
import { pureSha256 } from '../src/lib/hash/sha256.ts';
import { bigIntToBytes, bytesToBigInt } from '../src/lib/math/bytes.ts';
import { mod, N } from '../src/lib/math/field.ts';
import { G, INFINITY, multiply } from '../src/lib/math/point.ts';
import { randomBelow, seededRandom } from '../src/lib/random.ts';

const digest = (text: string) => pureSha256(new TextEncoder().encode(text));
const a = digest('morning');
const b = digest('evening');

function low(signature: Signature): Signature {
  const { r, s } = signature;
  return Object.freeze({ r, s: s > N / 2n ? N - s : s });
}

test('RFC 6979 matches the published Satoshi Nakamoto vector', () => {
  const hash = digest('Satoshi Nakamoto');
  const sig = signDeterministic(hash, 1n);
  expect(sig).toEqual({
    r: 0x934b1ea10a4b3c1757e2b0c017d0b6143ce3c9a7e6a4a49860d7a6ab210ee3d8n,
    s: 0x2442ce9d2b916064108014783e923ec36b49743e2ffa1c4496f01a512aafd9e5n,
  });
  expect(Object.isFrozen(sig)).toBe(true);
  expect(verifySignature(sig, hash, G)).toBe(true);
  expect(signDeterministic(bigIntToBytes(N + 1n), 1n)).toEqual(signDeterministic(bigIntToBytes(1n), 1n));
});

test('30 seeded raw pairs verify and recover with either or both s values normalized', () => {
  const random = seededRandom('two messages');
  const changes = new Set<string>();
  for (let i = 0; i < 30; i++) {
    const d = randomBelow(N - 1n, random) + 1n;
    const k = randomBelow(N - 1n, random) + 1n;
    const key = multiply(d, G);
    const h1 = pureSha256(random(13));
    const h2 = pureSha256(random(29));
    const first = signWithNonce(h1, d, k);
    const second = signWithNonce(h2, d, k);
    expect(Object.isFrozen(first)).toBe(true);
    expect(verifySignature(first, h1, key)).toBe(true);
    expect(verifySignature(second, h2, key)).toBe(true);
    expect(first.r).toBe(second.r);
    for (const s1 of [first, low(first)]) {
      for (const s2 of [second, low(second)]) {
        changes.add([s1.s !== first.s, s2.s !== second.s].join());
        const result = recoverKeyFromNonceReuse(
          { hash32: h1, signature: s1 }, { hash32: h2, signature: s2 }, key,
        );
        const flipped = s1.s !== first.s;
        const expectedK = flipped ? N - k : k;
        const steps = {
          z1: bytesToBigInt(h1), z2: bytesToBigInt(h2), s1: s1.s,
          s2Used: flipped ? N - second.s : second.s, r: first.r, k: expectedK, d,
        };
        expect(result).toEqual({ ok: true, k: expectedK, d, steps });
        expect(Object.isFrozen(result)).toBe(true);
        expect(result.ok && Object.isFrozen(result.steps)).toBe(true);
      }
    }
  }
  expect(changes.size).toBe(4);
});

test('deterministic signatures on different messages have different r', () => {
  const first = { hash32: a, signature: signDeterministic(a, 1n) };
  const second = { hash32: b, signature: signDeterministic(b, 1n) };
  expect(first.signature.r).not.toBe(second.signature.r);
  expect(recoverKeyFromNonceReuse(first, second, G)).toEqual({ ok: false, reason: 'different-r' });
});

test('repeated messages and equal residues do not disclose a key', () => {
  const first = { hash32: a, signature: signWithNonce(a, 1n, 3n) };
  const again = { hash32: a, signature: signWithNonce(a, 1n, 3n) };
  expect(recoverKeyFromNonceReuse(first, again, G)).toEqual({ ok: false, reason: 'same-message' });
  const one = bigIntToBytes(1n);
  const equivalent = bigIntToBytes(N + 1n);
  const left = { hash32: one, signature: signWithNonce(one, 1n, 3n) };
  const right = { hash32: equivalent, signature: signWithNonce(equivalent, 1n, 3n) };
  expect(recoverKeyFromNonceReuse(left, right, G)).toEqual({ ok: false, reason: 'same-message' });
});

test('recovery works from copied buffers and rejects wrong keys or inconsistent pairs', () => {
  // Copied byte buffers and plain-object signatures still recover the key: only the numbers matter.
  const first = { hash32: a.slice(), signature: { ...signWithNonce(a, 1n, 3n) } };
  const second = { hash32: b.slice(), signature: { ...signWithNonce(b, 1n, 3n) } };
  expect(recoverKeyFromNonceReuse(first, second, G)).toMatchObject({ ok: true, d: 1n, k: 3n });
  const failure = { ok: false, reason: 'no-match' };
  expect(recoverKeyFromNonceReuse(first, second, multiply(2n, G))).toEqual(failure);
  expect(recoverKeyFromNonceReuse(first, second, INFINITY)).toEqual(failure);
  // Two signatures that did not truly share a nonce give a key that fails the public-key check.
  expect(recoverKeyFromNonceReuse(first, { ...second, signature: first.signature }, G)).toEqual(failure);
});

test('a zero denominator skips to the opposite sign', () => {
  const h1 = bigIntToBytes(1n);
  const h2 = bigIntToBytes(mod(-1n - 2n * G.x, N));
  const first = { hash32: h1, signature: signWithNonce(h1, 1n, 1n) };
  const second = { hash32: h2, signature: signWithNonce(h2, 1n, 1n) };
  expect(second.signature.s).toBe(N - first.signature.s);
  expect(recoverKeyFromNonceReuse(first, { ...second, signature: first.signature }, G).ok).toBe(true);
});

test('signers reject invalid scalars, hashes and a supplied nonce yielding zero s', () => {
  for (const bad of [0n, N, -1n]) {
    expect(() => signWithNonce(a, bad, 1n)).toThrow(RangeError);
    expect(() => signWithNonce(a, 1n, bad)).toThrow(RangeError);
    expect(() => signDeterministic(a, bad)).toThrow(RangeError);
  }
  const short = a.slice(1);
  expect(() => signWithNonce(short, 1n, 1n)).toThrow(RangeError);
  expect(() => signDeterministic(short, 1n)).toThrow(RangeError);
  expect(() => signWithNonce(bigIntToBytes(N - G.x), 1n, 1n)).toThrow(RangeError);
});

test('verification rejects invalid inputs and mismatched messages', () => {
  const sig = signWithNonce(a, 1n, 3n);
  expect(verifySignature(sig, b, G)).toBe(false);
  expect(verifySignature(sig, a.slice(1), G)).toBe(false);
  expect(verifySignature(sig, a, INFINITY)).toBe(false);
  expect(verifySignature(sig, a, { ...G, y: 0n })).toBe(false);
  for (const bad of [0n, N]) {
    expect(verifySignature({ ...sig, r: bad }, a, G)).toBe(false);
    expect(verifySignature({ ...sig, s: bad }, a, G)).toBe(false);
  }
});
