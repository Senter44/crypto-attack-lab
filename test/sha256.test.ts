import { createHash } from 'node:crypto';
import { expect, test } from 'vitest';
import { pureSha256 } from '../src/lib/hash/sha256.ts';
import { seededRandom } from '../src/lib/random.ts';

test('SHA-256 matches Node on 100 seeded inputs, including padding boundaries', () => {
  const random = seededRandom('sha inputs');
  const lengths = [0, 1, 55, 56, 63, 64, 65, 119, 120, 200];
  for (let i = 0; i < 100; i++) {
    const bytes = random(lengths[i] ?? random(1)[0]! % 201);
    const copy = bytes.slice();
    const expected = createHash('sha256').update(bytes).digest();
    expect(pureSha256(bytes)).toEqual(new Uint8Array(expected));
    expect(bytes).toEqual(copy);
  }
});
