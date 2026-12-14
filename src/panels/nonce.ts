import { nonceFix, nonceStory, nonceStory2 } from '../content/copy.ts';
import { box, button, el, live, panel, snippet, values } from '../dom.ts';
import { shortHex } from '../format.ts';
import {
  recoverKeyFromNonceReuse, signDeterministic, signWithNonce, type Signature,
} from '../lib/attacks/nonce-reuse.ts';
import { pureSha256 } from '../lib/hash/sha256.ts';
import { bytesToBigInt } from '../lib/math/bytes.ts';
import { N } from '../lib/math/field.ts';
import { G, multiply } from '../lib/math/point.ts';
import { browserRandom, randomBelow, seededRandom, type Random } from '../lib/random.ts';

const alice = 'Pay Alice 10 coins';
const bob = 'Pay Bob 5 coins';

export function walletDemo(random?: Random) {
  const d = randomBelow(N - 1n, random ?? seededRandom('wallet')) + 1n;
  const k = randomBelow(N - 1n, random ?? seededRandom('nonce')) + 1n;
  const publicKey = multiply(d, G);
  const encoder = new TextEncoder();
  const a = pureSha256(encoder.encode(alice));
  const b = pureSha256(encoder.encode(bob));

  function pair(sign: (hash: Uint8Array) => Signature) {
    const first = sign(a);
    const second = sign(b);
    const recover = () => recoverKeyFromNonceReuse(
      { hash32: a, signature: first }, { hash32: b, signature: second }, publicKey,
    );
    return Object.freeze({ first, second, recover });
  }

  return Object.freeze({
    d, z1: bytesToBigInt(a), z2: bytesToBigInt(b),
    broken: pair(hash => signWithNonce(hash, d, k)),
    fixed: pair(hash => signDeterministic(hash, d)),
  });
}

type Wallet = ReturnType<typeof walletDemo>;

function signatures({ z1, z2, broken: { first, second } }: Wallet) {
  return box('setup',
    el('h3', 'Two signed messages'),
    el('h4', alice),
    values(['z₁', shortHex(z1)], ['s₁', shortHex(first.s)]),
    el('h4', bob),
    values(['z₂', shortHex(z2)], ['s₂', shortHex(second.s)]),
    values(['r₁ = r₂', shortHex(first.r)]),
    el('p', 'Each z is a message hash. The only visible clue is the identical r in both signatures.'),
  );
}

function recovery({ broken, d }: Wallet) {
  const result = broken.recover();
  if (!result.ok || result.d !== d) throw new RangeError('Could not verify the recovered wallet key');
  return box('recovered',
    el('h3', 'Recovered key matches the wallet: ✓ yes'),
    values(['Nonce k', shortHex(result.k)], ['Private key d', shortHex(result.d)]),
  );
}

function protection({ fixed }: Wallet) {
  const result = fixed.recover();
  if (result.ok || result.reason !== 'different-r') throw new RangeError('Expected different signatures');
  return box('fix split',
    box('',
      el('h3', 'The fix holds: nothing recovered'),
      el('p', 'With signDeterministic, r₁ ≠ r₂. The same attack returns ' + result.reason + '.'),
      values(['r₁', shortHex(fixed.first.r)], ['r₂', shortHex(fixed.second.r)]),
      el('p', 'These messages differ. Signing the same message again gives the same signature.'),
    ),
    box('context', el('p', nonceStory), el('p', nonceStory2), el('p', nonceFix)),
  );
}

export function noncePanel(random: Random = browserRandom) {
  let wallet = walletDemo();
  const setup = box('', signatures(wallet));
  const result = live('result');
  const fix = live('protection');
  const run = () => result.replaceChildren(recovery(wallet));
  const fresh = () => {
    wallet = walletDemo(random);
    setup.replaceChildren(signatures(wallet));
    run();
    fix.replaceChildren(protection(wallet));
  };
  const code = box('example',
    el('h3', 'The broken code'),
    snippet([
      'const k = drawNonce()',
      'function sign(message) {',
      '  const hash = sha256(message)',
      '  return signWithNonce(hash, d, k)',
      '}',
    ], 0),
    el('p', 'The wallet picks k outside the signer. Every payment uses the same secret number.'),
    box('controls', button('Break it', run), button('New wallet', fresh, 'secondary')),
  );
  run();
  fix.append(protection(wallet));
  return panel('nonce', '01', 'The signature that gives up its key',
    'Sign twice with the same number, lose everything', code, setup, result, fix);
}
