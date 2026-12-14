import { createHmac } from 'node:crypto';
import { expect, test } from 'vitest';
import { pureHmacSha256 } from '../src/lib/hash/hmac.ts';
import { seededRandom } from '../src/lib/random.ts';

test('HMAC matches Node on 50 seeded inputs with short, block-sized and long keys', () => {
  const random = seededRandom('hmac inputs');
  for (let i = 0; i < 50; i++) {
    const key = random([0, 63, 64, 65, 128][i] ?? random(1)[0]!);
    const message = random(i * 4);
    const expected = createHmac('sha256', key).update(message).digest();
    expect(pureHmacSha256(key, message)).toEqual(new Uint8Array(expected));
  }
});
