import { passwordFix } from '../content/copy.ts';
import { box, button, el, live, panel, snippet, values } from '../dom.ts';
import { decise, humanTime, projectCrackSeconds, shortHex } from '../format.ts';
import {
  CANDIDATES, USERS, crackUnsalted, deriveSalted, hashUnsalted, makeSaltedRecord,
} from '../lib/attacks/password-hash.ts';
import { PAGE_PBKDF2_ITERATIONS } from '../lib/config.ts';
import { bytesToBigInt } from '../lib/math/bytes.ts';
import { browserRandom, type Random } from '../lib/random.ts';

const store = Object.freeze(USERS.map(({ name, password }) => Object.freeze({
  name, hash: hashUnsalted(password),
})));

export function passwordDemo() {
  return Object.freeze(store.map(({ name, hash }) => {
    const { found, guesses } = crackUnsalted(hash, CANDIDATES);
    if (found === null) throw new RangeError('Toy password missing from the dictionary');
    return Object.freeze({ name, hash, found, guesses });
  }));
}

export function projection(ms: number) {
  const count = CANDIDATES.length * USERS.length;
  const seconds = projectCrackSeconds(ms, count);
  return Object.freeze({ count, seconds, duration: humanTime(seconds) });
}

export async function saltedDemo(iterations: number, random: Random, now: () => number) {
  const records = await Promise.all(
    USERS.map(user => makeSaltedRecord(user.password, iterations, random)),
  );
  const hashes = Object.freeze(records.map(record => bytesToBigInt(record.hash)));
  const uniqueSalts = new Set(records.map(record => bytesToBigInt(record.salt))).size === records.length;
  const salt = records[0]!.salt;
  const start = now();
  await deriveSalted(CANDIDATES[0]!, salt, iterations);
  const ms = now() - start;
  return Object.freeze({ hashes, ms, uniqueSalts });
}

function recovered() {
  const guesses = passwordDemo().map(({ name, found, guesses }) =>
    box('guess', el('h4', name), el('code', found), el('span', guesses + ' guesses')),
  );
  return box('recovered',
    el('h3', 'Passwords recovered'),
    box('guesses', ...guesses),
    el('p', 'One match reveals both Mira’s and Jo’s passwords. The counts show each search separately.'),
  );
}

function comparison({ hashes, ms, uniqueSalts }: Awaited<ReturnType<typeof saltedDemo>>) {
  if (!uniqueSalts) return el('p', 'Salt collision. Reload to generate fresh salts.');
  const data = hashes.map((hash, i) => [USERS[i]!.name, shortHex(hash)] as const);
  const { count, duration } = projection(ms);
  return box('split',
    box('',
      el('h3', 'The fix · A separate salt for each user'),
      values(...data),
      el('p', 'Mira and Jo now have different hashes. Each salt requires a separate search.'),
    ),
    box('',
      el('h3', 'The fix · Slow down each guess'),
      el('strong', duration, 'estimate'),
      el('p', 'Estimated time for ' + CANDIDATES.length + ' words × ' + USERS.length +
        ' users, or ' + count.toLocaleString('en-US') + ' derivations.'),
      el('p', 'Based on one measured PBKDF2-HMAC-SHA256 guess here (' + decise(ms, 2) +
        ' ms). The page never runs the full salted search.'),
    ),
  );
}

export function passwordPanel(
  iterations = PAGE_PBKDF2_ITERATIONS, random: Random = browserRandom, now = () => performance.now(),
) {
  const result = live('result');
  const run = () => result.replaceChildren(recovered());
  const code = box('example',
    el('h3', 'The broken code'),
    snippet([
      'function save(password) {',
      '  return hashUnsalted(password)',
      '}',
    ], 1),
    box('controls', button('Break it', run)),
  );
  const rows = store.map(({ name, hash }) => [name, shortHex(BigInt('0x' + hash))] as const);
  const setup = box('setup',
    el('h3', 'Unsalted SHA-256 hashes'),
    values(...rows),
    el('p', 'Mira and Jo have the same hash. They chose the same password.'),
  );
  run();
  const benchmark = live('benchmark');
  benchmark.append(el('p', 'Creating salted records and timing one PBKDF2 guess…'));
  void saltedDemo(iterations, random, now).then(
    data => benchmark.replaceChildren(comparison(data)),
    () => benchmark.replaceChildren(el('p', 'PBKDF2 unavailable. Check Web Crypto in a secure context.')),
  );
  const fix = box('fix', benchmark, el('p', passwordFix));
  return panel('passwords', '03', 'Fast hashes and no salt',
    'Unsalted hashes crack together; salt and slowness stop that', code, setup, result, fix);
}
