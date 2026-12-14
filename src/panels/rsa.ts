import { rsaReal, rsaSize, toySecrets } from '../content/copy.ts';
import { box, button, el, live, panel, snippet, values } from '../dom.ts';
import {
  breakTinyRsa, encrypt, generateTinyKey, numberToText, textToNumber, type TinyRsaResult,
} from '../lib/attacks/tiny-rsa.ts';
import { PAGE_RSA_BITS } from '../lib/config.ts';
import { browserRandom, randomBelow, seededRandom, type Random } from '../lib/random.ts';

export function rsaDemo(random?: Random) {
  const { publicKey } = generateTinyKey(PAGE_RSA_BITS, random ?? seededRandom('rsa'));
  const index = random ? Number(randomBelow(BigInt(toySecrets.length), random)) : 0;
  const ciphertext = encrypt(textToNumber(toySecrets[index]!), publicKey);
  const recover = (source: Random, budget = 20_000) => breakTinyRsa(publicKey, ciphertext, source, budget);
  return Object.freeze({ publicKey, ciphertext, recover });
}

function inputs({ publicKey, ciphertext }: ReturnType<typeof rsaDemo>) {
  return values(['Modulus n', publicKey.n], ['Exponent e', publicKey.e], ['Ciphertext', ciphertext]);
}

function recovered(result: Extract<TinyRsaResult, { ok: true }>, total: number) {
  return box('recovered',
    el('h3', 'Recovered secret: ' + numberToText(result.message)),
    values(['Prime p', result.p], ['Prime q', result.q], ['φ', result.phi], ['Private key d', result.d]),
    el('p', 'Factoring took ' + total + ' iterations in total.'),
  );
}

function protection() {
  return box('fix split',
    box('scale',
      el('h3', 'The fix · Choose a larger key'),
      el('p', '64 bits · about 20 decimal digits', 'small-key'),
      el('p', '2048 bits · about 617 decimal digits', 'large-key'),
      el('p', 'At that size, the same method would not finish before the sun burns out.'),
    ),
    box('context', el('p', rsaSize), el('p', rsaReal)),
  );
}

export function rsaPanel(random: Random = browserRandom, maxAttempts = 512) {
  let demo = rsaDemo();
  const result = live('result');
  const data = box('', inputs(demo));
  let timer: number | undefined;

  // A single 20,000-step trial often runs out. Yield between independent starts and count all work.
  function run(source: Random, attempt = 1, previous = 0) {
    window.clearTimeout(timer);
    const outcome = demo.recover(source);
    const total = previous + outcome.iterations;
    if (outcome.ok) {
      result.replaceChildren(recovered(outcome, total));
    } else if (attempt >= maxAttempts || outcome.reason !== 'budget') {
      result.replaceChildren(el('p', 'Budget reached after ' + total + ' iterations. Try Break it again.'));
    } else {
      if (attempt === 1) result.replaceChildren(el('p', 'Factoring the public modulus…'));
      timer = window.setTimeout(() => run(source, attempt + 1, total), 0);
    }
  }

  const fresh = () => {
    demo = rsaDemo(random);
    data.replaceChildren(inputs(demo));
    run(random);
  };
  const code = box('example',
    el('h3', 'The broken code'),
    snippet([
      'const { publicKey } =',
      '  generateTinyKey(64, random)',
      'const m = textToNumber(secret)',
      'const c = encrypt(m, publicKey)',
    ], 1),
    box('controls', button('Break it', () => run(random)), button('New key', fresh, 'secondary')),
  );
  const setup = box('setup',
    el('h3', 'Public key and ciphertext'), data,
    el('p', 'Splitting n into its two primes gives us everything we need to rebuild the private key.'),
  );
  run(seededRandom('attack'));
  return panel('rsa', '02', 'A key too small to keep a secret',
    'A 64-bit RSA key falls in a blink', code, setup, result, protection());
}
