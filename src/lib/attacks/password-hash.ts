// Educational, variable-time code: not for real keys.
import { pureSha256 } from '../hash/sha256.ts';
import { bytesToHex } from '../math/bytes.ts';
import type { Random } from '../random.ts';

export const CANDIDATE_WORDS = Object.freeze([
  'apple', 'cloud', 'river', 'garden', 'music', 'bottle', 'bread', 'beach', 'window', 'paper',
  'coffee', 'smile', 'chair', 'clock', 'tiger', 'summer', 'green', 'shoes', 'flower', 'pencil',
  'pillow', 'stone', 'train', 'lemon', 'moon', 'house', 'snow', 'table', 'rain', 'orange',
  'honey', 'forest', 'star', 'plate', 'turtle', 'book', 'water', 'lamp', 'socks', 'kitchen',
]);
export const CANDIDATE_ENDINGS = Object.freeze([
  '', '1', '123', '!', '2024', '2025', '7', '42', '99', '?', '22', '00',
]);
export const CANDIDATES = Object.freeze(
  CANDIDATE_WORDS.flatMap(word => CANDIDATE_ENDINGS.map(ending => word + ending)),
);

export const USERS = Object.freeze([
  Object.freeze({ name: 'Mira', password: 'river!' }),
  Object.freeze({ name: 'Theo', password: 'lemon42' }),
  Object.freeze({ name: 'Jo', password: 'river!' }),
  Object.freeze({ name: 'Noor', password: 'lamp2025' }),
]);

export type SaltedRecord = Readonly<{ salt: Uint8Array; iterations: number; hash: Uint8Array }>;
export type GuessResult = Readonly<{ found: string | null; guesses: number }>;
export type SaltedResult = GuessResult & Readonly<{ aborted: boolean }>;
export type GuessOptions = Readonly<{
  signal?: AbortSignal;
  onProgress?: (guesses: number) => void;
}>;

const encoder = new TextEncoder();

export function hashUnsalted(password: string): string {
  return bytesToHex(pureSha256(encoder.encode(password)));
}

export async function deriveSalted(
  password: string, salt: Uint8Array, iterations: number,
): Promise<Uint8Array> {
  if (!Number.isInteger(iterations) || iterations < 1 || iterations > 0x7fffffff) {
    throw new RangeError('Expected a positive 32-bit signed iteration count');
  }
  const params = { name: 'PBKDF2', hash: 'SHA-256', salt: new Uint8Array(salt), iterations };
  const subtle = globalThis.crypto.subtle;
  const key = await subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await subtle.deriveBits(params, key, 256));
}

export async function makeSaltedRecord(
  password: string, iterations: number, random: Random,
): Promise<SaltedRecord> {
  const salt = new Uint8Array(random(16));
  if (salt.length !== 16) throw new RangeError('Expected a 16-byte salt');
  const hash = await deriveSalted(password, salt, iterations);
  // Typed arrays with elements cannot be frozen. Expose independent copies from a frozen record.
  return Object.freeze({
    get salt() { return salt.slice(); },
    iterations,
    get hash() { return hash.slice(); },
  });
}

function equalBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i]! ^ b[i]!;
  return diff === 0;
}

/** Walk the word list: hash each word and compare with the stored hash. Stop at the first match. */
export function crackUnsalted(targetHex: string, candidates: readonly string[]): GuessResult {
  let guesses = 0;
  for (const word of candidates) {
    guesses++;
    if (hashUnsalted(word) === targetHex) return Object.freeze({ found: word, guesses });
  }
  return Object.freeze({ found: null, guesses });
}

/** The same walk, but each guess pays for one PBKDF2 derivation with the record's salt. */
export async function crackSalted(
  record: SaltedRecord, candidates: readonly string[], options: GuessOptions = {},
): Promise<SaltedResult> {
  const { onProgress, signal } = options;
  const salt = record.salt;
  const target = record.hash;
  let guesses = 0;
  for (const word of candidates) {
    if (signal?.aborted) break;
    const derived = await deriveSalted(word, salt, record.iterations);
    guesses++;
    if (guesses % 10 === 0 && !signal?.aborted) onProgress?.(guesses);
    if (signal?.aborted) break;
    if (equalBytes(derived, target)) return Object.freeze({ found: word, guesses, aborted: false });
  }
  return Object.freeze({ found: null, guesses, aborted: signal?.aborted ?? false });
}
