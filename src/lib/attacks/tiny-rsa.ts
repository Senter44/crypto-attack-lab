// Educational, variable-time code: not for real keys.
import { bigIntToBytes, bytesToBigInt } from '../math/bytes.ts';
import { modInverse, modPow } from '../math/field.ts';
import { randomBelow, type Random } from '../random.ts';

const BASES = Object.freeze([2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n, 41n]);
const LIMIT = 2n ** 80n;
const E = 65537n;

export type PublicKey = Readonly<{ n: bigint; e: bigint }>;
export type PrivateKey = Readonly<{ n: bigint; d: bigint; p: bigint; q: bigint }>;
export type TinyKey = Readonly<{ publicKey: PublicKey; privateKey: PrivateKey }>;
type Factors = Readonly<{ ok: true; p: bigint; q: bigint; iterations: number }>;
type Failure = Readonly<{ ok: false; reason: 'prime' | 'budget'; iterations: number }>;
export type FactorResult = Factors | Failure;
export type TinyRsaResult = Failure | (Factors & Readonly<{ phi: bigint; d: bigint; message: bigint }>);

function gcd(a: bigint, b: bigint): bigint {
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
}

function passesBase(n: bigint, base: bigint, odd: bigint, twos: number): boolean {
  let x = modPow(base, odd, n);
  if (x === 1n || x === n - 1n) return true;
  for (let i = 1; i < twos; i++) {
    x = x * x % n;
    if (x === n - 1n) return true;
  }
  return false;
}

export function isProbablePrime(n: bigint): boolean {
  if (n >= LIMIT) throw new RangeError('Miller–Rabin is limited to numbers below 2^80');
  if (n < 2n) return false;
  for (const base of BASES) {
    if (n % base === 0n) return n === base;
  }
  // Write n - 1 as odd * 2^twos, then test every fixed Miller–Rabin base.
  let odd = n - 1n;
  let twos = 0;
  while ((odd & 1n) === 0n) {
    odd >>= 1n;
    twos++;
  }
  return BASES.every(base => passesBase(n, base, odd, twos));
}

function drawPrime(bits: number, random: Random, exclude?: bigint): bigint {
  const prefix = 3n << BigInt(bits - 2);
  const span = 1n << BigInt(bits - 3);
  for (let attempt = 0; attempt < 4096; attempt++) {
    const candidate = prefix | (randomBelow(span, random) << 1n) | 1n;
    if (candidate === exclude || gcd(E, candidate - 1n) !== 1n) continue;
    if (isProbablePrime(candidate)) return candidate;
  }
  throw new RangeError('Random source failed to produce a suitable distinct prime');
}

export function generateTinyKey(modulusBits: number, random: Random): TinyKey {
  if (modulusBits < 24 || modulusBits > 80 || modulusBits % 2 !== 0) {
    throw new RangeError('Expected an even modulus size from 24 through 80 bits');
  }
  const p = drawPrime(modulusBits / 2, random);
  const q = drawPrime(modulusBits / 2, random, p);
  const n = p * q;
  const d = modInverse(E, (p - 1n) * (q - 1n));
  const publicKey = Object.freeze({ n, e: E });
  const privateKey = Object.freeze({ n, d, p, q });
  return Object.freeze({ publicKey, privateKey });
}

const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

export function textToNumber(text: string): bigint {
  // A leading zero byte would be lost in the integer representation. Reserve zero for empty text.
  if (text.startsWith('\0')) throw new RangeError('Leading NUL cannot be preserved in an integer');
  const bytes = new TextEncoder().encode(text);
  if (decoder.decode(bytes) !== text) throw new TypeError('Expected well-formed Unicode text');
  return bytesToBigInt(bytes);
}

export function numberToText(m: bigint): string {
  if (m < 0n) throw new RangeError('Text requires an unsigned integer');
  if (m === 0n) return '';
  return decoder.decode(bigIntToBytes(m, Math.ceil(m.toString(16).length / 2)));
}

function checkRepresentative(value: bigint, n: bigint): void {
  if (n < 2n || n >= LIMIT) throw new RangeError('Expected a tiny RSA modulus below 2^80');
  if (value < 0n || value >= n) throw new RangeError('RSA input must satisfy 0 <= input < n');
}

export function encrypt(m: bigint, { n, e }: PublicKey): bigint {
  checkRepresentative(m, n);
  if (e <= 1n) throw new RangeError('Expected a public exponent greater than one');
  return modPow(m, e, n);
}

export function decrypt(c: bigint, { n, d }: PrivateKey): bigint {
  checkRepresentative(c, n);
  if (d <= 0n) throw new RangeError('Expected a positive private exponent');
  return modPow(c, d, n);
}

function factors(n: bigint, divisor: bigint, iterations: number): Factors {
  const other = n / divisor;
  const [p, q] = divisor <= other ? [divisor, other] : [other, divisor];
  return Object.freeze({ ok: true, p, q, iterations });
}

// Brent's batched gcd. When a whole batch collides modulo n, check its saved differences
// individually. This avoids replaying (and potentially exceeding the budget for) polynomial steps.
function batchDivisor(n: bigint, differences: readonly bigint[]): bigint {
  const product = differences.reduce((acc, value) => acc * value % n, 1n);
  const divisor = gcd(n, product);
  if (divisor !== n) return divisor;
  for (const difference of differences) {
    const candidate = gcd(n, difference);
    if (candidate > 1n && candidate < n) return candidate;
  }
  return n;
}

export function factorPollardBrent(n: bigint, random: Random, maxIterations: number): FactorResult {
  if (!Number.isSafeInteger(maxIterations) || maxIterations < 0) {
    throw new RangeError('Iteration budget must be a non-negative safe integer');
  }
  if (n < 2n) throw new RangeError('Expected an integer of at least two');
  if (isProbablePrime(n)) return Object.freeze({ ok: false, reason: 'prime', iterations: 0 });
  if (n % 2n === 0n) return factors(n, 2n, 0);

  let iterations = 0;
  while (iterations < maxIterations) {
    let y = randomBelow(n - 1n, random) + 1n;
    const constant = randomBelow(n - 1n, random) + 1n;
    const advance = () => {
      iterations++;
      y = (y * y + constant) % n;
    };

    // Double the distance between checkpoints. A full collision restarts with a new polynomial.
    let divisor = 1n;
    for (let span = 1; divisor === 1n && iterations < maxIterations; span *= 2) {
      const x = y;
      for (let i = 0; i < span && iterations < maxIterations; i++) advance();
      let remaining = span;
      while (remaining > 0 && divisor === 1n && iterations < maxIterations) {
        const size = Math.min(64, remaining, maxIterations - iterations);
        const differences: bigint[] = [];
        for (let i = 0; i < size; i++) {
          advance();
          differences.push(x > y ? x - y : y - x);
        }
        divisor = batchDivisor(n, differences);
        remaining -= size;
      }
    }
    if (divisor > 1n && divisor < n) return factors(n, divisor, iterations);
  }
  return Object.freeze({ ok: false, reason: 'budget', iterations });
}

export function breakTinyRsa(
  { n, e }: PublicKey, ciphertext: bigint, random: Random, maxIterations: number,
): TinyRsaResult {
  checkRepresentative(ciphertext, n);
  if (e <= 1n) throw new RangeError('Expected a public exponent greater than one');
  const result = factorPollardBrent(n, random, maxIterations);
  if (!result.ok) return result;
  const { p, q } = result;
  if (p === q || !isProbablePrime(p) || !isProbablePrime(q)) {
    throw new RangeError('Tiny RSA requires two distinct prime factors');
  }
  const phi = (p - 1n) * (q - 1n);
  const d = modInverse(e, phi);
  const message = decrypt(ciphertext, { n, d, p, q });
  return Object.freeze({ ...result, phi, d, message });
}
