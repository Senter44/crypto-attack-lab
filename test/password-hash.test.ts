import { createHash, pbkdf2Sync } from 'node:crypto';
import { expect, test } from 'vitest';
import {
  CANDIDATE_ENDINGS, CANDIDATE_WORDS, CANDIDATES, USERS, crackSalted, crackUnsalted,
  deriveSalted, hashUnsalted, makeSaltedRecord,
} from '../src/lib/attacks/password-hash.ts';
import { seededRandom } from '../src/lib/random.ts';

const demo = USERS[0]!.password;
const missing = 'absent from the lab';

test('frozen data has 40 × 12 ordered combinations and exactly one shared password', () => {
  for (const group of [CANDIDATE_WORDS, CANDIDATE_ENDINGS, CANDIDATES, USERS]) {
    expect(Object.isFrozen(group)).toBe(true);
  }
  expect(CANDIDATE_WORDS).toHaveLength(40);
  expect(CANDIDATE_ENDINGS).toHaveLength(12);
  expect(CANDIDATE_ENDINGS[0]).toBe('');
  expect(CANDIDATES).toEqual(CANDIDATE_WORDS.flatMap(word => CANDIDATE_ENDINGS.map(end => word + end)));
  expect(new Set(CANDIDATES).size).toBe(480);
  expect(USERS).toHaveLength(4);
  expect(new Set(USERS.map(user => user.name)).size).toBe(4);
  expect(new Set(USERS.map(user => user.password)).size).toBe(3);
  for (const user of USERS) {
    expect(Object.isFrozen(user)).toBe(true);
    expect(CANDIDATES).toContain(user.password);
  }
});

test('unsalted hashes use lowercase SHA-256 of UTF-8', () => {
  const text = 'มะม่วง🌻';
  expect(hashUnsalted(text)).toBe(createHash('sha256').update(text).digest('hex'));
});

test('equal passwords share an unsalted digest but salts and derived hashes differ', async () => {
  const random = seededRandom('pair');
  const pair = USERS.filter(user => USERS.some(other => other !== user && other.password === user.password));
  expect(pair).toHaveLength(2);
  const [a, b] = pair.map(user => user.password);
  expect(hashUnsalted(a!)).toBe(hashUnsalted(b!));
  const first = await makeSaltedRecord(a!, 1000, random);
  const second = await makeSaltedRecord(b!, 1000, random);
  expect(Object.isFrozen(first)).toBe(true);
  expect(first.salt).toHaveLength(16);
  expect(first.hash).toHaveLength(32);
  expect(first.iterations).toBe(1000);
  expect(first.salt).not.toEqual(second.salt);
  expect(first.hash).not.toEqual(second.hash);
  expect(first.hash).toEqual(await deriveSalted(a!, first.salt, 1000));
});

test('records snapshot injected bytes and never expose mutable internal buffers', async () => {
  const salt = seededRandom('snapshot')(16);
  const copy = salt.slice();
  const pending = makeSaltedRecord(demo, 1, () => salt);
  salt.fill(0);
  const record = await pending;
  record.salt.fill(0);
  record.hash.fill(0);
  expect(record.salt).toEqual(copy);
  expect(record.hash).toEqual(await deriveSalted(demo, copy, 1));
});

test('PBKDF2 agrees with Node for ten seeded cases at 1, 2 and 1000 iterations', async () => {
  const random = seededRandom('PBKDF2');
  for (let i = 0; i < 10; i++) {
    const password = '☕' + random(i * 3).join('-');
    const salt = random(16);
    const iterations = [1, 2, 1000][i % 3]!;
    const expected = pbkdf2Sync(password, salt, iterations, 32, 'sha256');
    expect(await deriveSalted(password, salt, iterations)).toEqual(new Uint8Array(expected));
  }
});

test('invalid iteration counts and short salt draws fail', async () => {
  for (const count of [0, -1, 1.5, NaN, 2 ** 32]) {
    await expect(deriveSalted(demo, new Uint8Array(16), count)).rejects.toThrow(RangeError);
  }
  await expect(makeSaltedRecord(demo, 1, () => new Uint8Array(15))).rejects.toThrow(RangeError);
});

test('the unsalted demonstration stops at the first match for every user', () => {
  for (const { password } of USERS) {
    const result = crackUnsalted(hashUnsalted(password), CANDIDATES);
    expect(Object.isFrozen(result)).toBe(true);
    expect(result).toEqual({ found: password, guesses: CANDIDATES.indexOf(password) + 1 });
  }
  expect(crackUnsalted(hashUnsalted(demo), [demo, demo])).toEqual({ found: demo, guesses: 1 });
  expect(crackUnsalted(hashUnsalted(missing), CANDIDATES)).toEqual({ found: null, guesses: 480 });
});

test('the salted demonstration reports increasing tens and finds a demo user', async () => {
  const record = await makeSaltedRecord(demo, 1000, seededRandom('progress'));
  const calls: number[] = [];
  const result = await crackSalted(record, CANDIDATES, { onProgress: count => calls.push(count) });
  expect(Object.isFrozen(result)).toBe(true);
  expect(result).toEqual({ found: demo, guesses: CANDIDATES.indexOf(demo) + 1, aborted: false });
  expect(calls.length).toBeGreaterThanOrEqual(2);
  expect(calls).toEqual(Array.from({ length: Math.floor(result.guesses / 10) }, (_, i) => (i + 1) * 10));
});

test('abort before starting, during a derivation and at the first progress update', async () => {
  const record = await makeSaltedRecord(demo, 1000, seededRandom('abort'));
  const controller = new AbortController();
  const signal = controller.signal;
  const result = await crackSalted(record, CANDIDATES, { signal, onProgress: () => controller.abort() });
  expect(result).toEqual({ found: null, guesses: 10, aborted: true });
  expect(await crackSalted(record, CANDIDATES, { signal }))
    .toEqual({ found: null, guesses: 0, aborted: true });
  const pending = new AbortController();
  const running = crackSalted(record, [demo], { signal: pending.signal });
  pending.abort();
  expect(await running).toEqual({ found: null, guesses: 1, aborted: true });
});

test('the attack works on a plain copy and matches the stored hash alone', async () => {
  const record = await makeSaltedRecord(demo, 1, seededRandom('local'));
  // A copy of the record still works: recovery needs only its salt, iterations and hash.
  expect(await crackSalted({ ...record }, [demo])).toEqual({ found: demo, guesses: 1, aborted: false });
  // A word that is not in the list is never found, however long the list.
  expect(await crackSalted(record, [missing])).toEqual({ found: null, guesses: 1, aborted: false });
  // Plain hashing finds any word you put in the list, including one no user has.
  expect(crackUnsalted(hashUnsalted(missing), [missing])).toEqual({ found: missing, guesses: 1 });
});

test('both attacks recover a candidate password that belongs to no user', async () => {
  const loner: string = 'apple1';
  expect(CANDIDATES).toContain(loner);
  expect(USERS.every(user => user.password !== loner)).toBe(true);
  const position = CANDIDATES.indexOf(loner) + 1;
  expect(crackUnsalted(hashUnsalted(loner), CANDIDATES)).toEqual({ found: loner, guesses: position });
  const record = await makeSaltedRecord(loner, 1, seededRandom('apple'));
  expect(await crackSalted(record, CANDIDATES)).toEqual({ found: loner, guesses: position, aborted: false });
});
