// Educational, variable-time code: not for real keys.
import { pureSha256 } from './hash/sha256.ts';
import { bigIntToBytes, bytesToBigInt, concat } from './math/bytes.ts';

export type Random = (byteCount: number) => Uint8Array;

function allocate(count: number): Uint8Array<ArrayBuffer> {
  if (!Number.isSafeInteger(count) || count < 0) throw new RangeError('Invalid byte count');
  return new Uint8Array(count);
}

export const browserRandom: Random = (byteCount) => {
  const bytes = allocate(byteCount);
  const quota = 65536;
  for (let start = 0; start < byteCount; start += quota) {
    globalThis.crypto.getRandomValues(bytes.subarray(start, start + quota));
  }
  return bytes;
};

/** Reproducible demos only. Keep unused bytes so splitting a request preserves the stream. */
export function seededRandom(seed: string): Random {
  const prefix = new TextEncoder().encode(seed);
  let counter = 0n;
  let block: Uint8Array = new Uint8Array();
  let offset = 0;
  return (byteCount) => {
    const result = allocate(byteCount);
    let written = 0;
    while (written < byteCount) {
      if (offset === block.length) {
        block = pureSha256(concat(prefix, bigIntToBytes(counter++, 4)));
        offset = 0;
      }
      const take = Math.min(byteCount - written, block.length - offset);
      result.set(block.subarray(offset, offset + take), written);
      offset += take;
      written += take;
    }
    return result;
  };
}

export function randomBelow(max: bigint, random: Random): bigint {
  if (max <= 0n) throw new RangeError('Upper bound must be positive');
  if (max === 1n) return 0n;
  const bits = (max - 1n).toString(2).length;
  const width = Math.ceil(bits / 8);
  const mask = (1n << BigInt(bits)) - 1n;
  // Each independent draw succeeds with probability > 1/2. Bound broken injected sources.
  for (let draw = 0; draw < 128; draw++) {
    const bytes = random(width);
    if (bytes.length !== width) throw new RangeError('Random source returned the wrong byte count');
    const candidate = bytesToBigInt(bytes) & mask;
    if (candidate < max) return candidate;
  }
  throw new RangeError('Random source exhausted the rejection limit');
}
