// Educational, variable-time code: not for real keys.
// Adapted from the owner's mini-bitcoin-typescript.
import { pureHmacSha256 } from '../hash/hmac.ts';
import { bigIntToBytes, bytesToBigInt, concat } from '../math/bytes.ts';
import { mod, modInverse, N } from '../math/field.ts';
import { add, equals, G, isOnCurve, multiply, type Point } from '../math/point.ts';

export type Signature = Readonly<{ r: bigint; s: bigint }>;
export type SignedMessage = Readonly<{ hash32: Uint8Array; signature: Signature }>;
type Steps = Readonly<{
  z1: bigint;
  z2: bigint;
  s1: bigint;
  s2Used: bigint;
  r: bigint;
  k: bigint;
  d: bigint;
}>;

export type NonceReuseResult =
  | Readonly<{ ok: true; k: bigint; d: bigint; steps: Steps }>
  | Readonly<{ ok: false; reason: 'different-r' | 'same-message' | 'no-match' }>;

function hashValue(hash: Uint8Array): bigint {
  if (hash.length !== 32) throw new RangeError('Expected a 32-byte message hash');
  return bytesToBigInt(hash);
}

function validScalar(value: bigint): boolean {
  return value > 0n && value < N;
}

function rawSignature(z: bigint, d: bigint, k: bigint): Signature | null {
  const noncePoint = multiply(k, G);
  if (noncePoint.infinity) throw new RangeError('Expected a finite nonce point');
  const r = mod(noncePoint.x, N);
  const s = mod(modInverse(k, N) * (z + r * d), N);
  return r === 0n || s === 0n ? null : Object.freeze({ r, s });
}

export function signWithNonce(hash32: Uint8Array, d: bigint, k: bigint): Signature {
  const z = hashValue(hash32);
  if (!validScalar(d)) throw new RangeError('Private key must satisfy 1 <= d < N');
  if (!validScalar(k)) throw new RangeError('Nonce must satisfy 1 <= k < N');
  const signature = rawSignature(z, d, k);
  if (!signature) throw new RangeError('Nonce gives a zero signature component');
  return signature;
}

function hmac(key: Uint8Array, ...parts: Uint8Array[]): Uint8Array {
  return pureHmacSha256(key, concat(...parts));
}

/** RFC 6979 §3.2 with int2octets(d) and bits2octets(hash). */
function* deterministicNonces(z: bigint, d: bigint): Generator<bigint> {
  let key: Uint8Array = new Uint8Array(32);
  let value: Uint8Array = new Uint8Array(32).fill(1);
  const secret = bigIntToBytes(d);
  const reducedHash = bigIntToBytes(mod(z, N));
  key = hmac(key, value, Uint8Array.of(0), secret, reducedHash);
  value = hmac(key, value);
  key = hmac(key, value, Uint8Array.of(1), secret, reducedHash);
  value = hmac(key, value);
  for (;;) {
    value = hmac(key, value);
    const candidate = bytesToBigInt(value);
    if (validScalar(candidate)) yield candidate;
    // Step h also applies after r = 0 or s = 0.
    key = hmac(key, value, Uint8Array.of(0));
    value = hmac(key, value);
  }
}

export function signDeterministic(hash32: Uint8Array, d: bigint): Signature {
  const z = hashValue(hash32);
  if (!validScalar(d)) throw new RangeError('Private key must satisfy 1 <= d < N');
  for (const k of deterministicNonces(z, d)) {
    const signature = rawSignature(z, d, k);
    if (!signature) continue;
    const { r, s } = signature;
    return Object.freeze({ r, s: s > N / 2n ? N - s : s });
  }
  throw new RangeError('Nonce generator unexpectedly terminated');
}

export function verifySignature(sig: Signature, hash32: Uint8Array, publicKey: Point): boolean {
  if (hash32.length !== 32 || publicKey.infinity || !isOnCurve(publicKey)) return false;
  if (!validScalar(sig.r) || !validScalar(sig.s)) return false;
  const inverseS = modInverse(sig.s, N);
  const z = bytesToBigInt(hash32);
  const result = add(multiply(mod(z * inverseS, N), G), multiply(mod(sig.r * inverseS, N), publicKey));
  return !result.infinity && mod(result.x, N) === sig.r;
}

export function recoverKeyFromNonceReuse(
  first: SignedMessage, second: SignedMessage, publicKey: Point,
): NonceReuseResult {
  const z1 = hashValue(first.hash32);
  const z2 = hashValue(second.hash32);
  const { r, s: s1 } = first.signature;
  const { r: r2, s: s2 } = second.signature;
  if (r !== r2) return Object.freeze({ ok: false, reason: 'different-r' });
  if (mod(z1 - z2, N) === 0n) return Object.freeze({ ok: false, reason: 'same-message' });

  const failure = Object.freeze({ ok: false, reason: 'no-match' } as const);
  if (publicKey.infinity) return failure;

  // Normalizing either signature to low-s can change the recovered nonce to N - k.
  for (const s2Used of [s2, N - s2]) {
    const difference = mod(s1 - s2Used, N);
    if (difference === 0n) continue;
    const k = mod((z1 - z2) * modInverse(difference, N), N);
    const d = mod((s1 * k - z1) * modInverse(r, N), N);
    if (!equals(multiply(d, G), publicKey)) continue;
    const steps = Object.freeze({ z1, z2, s1, s2Used, r, k, d });
    return Object.freeze({ ok: true, k, d, steps });
  }
  return failure;
}
