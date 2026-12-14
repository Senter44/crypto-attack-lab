// @vitest-environment jsdom
import { expect, test, vi } from 'vitest';
import { rsaDemo, rsaPanel } from '../src/panels/rsa.ts';
import { isProbablePrime, numberToText } from '../src/lib/attacks/tiny-rsa.ts';
import { seededRandom } from '../src/lib/random.ts';

test('the seeded 64-bit key yields two primes and the original four characters', () => {
  const demo = rsaDemo();
  const { n } = demo.publicKey;
  expect(n.toString(2)).toHaveLength(64);
  const result = demo.recover(seededRandom('attack'));
  if (!result.ok) throw new RangeError(result.reason);
  expect(result.p * result.q).toBe(n);
  expect(isProbablePrime(result.p)).toBe(true);
  expect(isProbablePrime(result.q)).toBe(true);
  expect(numberToText(result.message)).toBe('4821');
  const view = rsaPanel();
  for (const value of [n, demo.ciphertext, result.p, result.q, result.phi, result.d, result.iterations]) {
    expect(view.textContent).toContain(String(value));
  }
  expect(view.querySelector('.recovered')?.textContent).toContain('4821');
});

test('a fresh toy key stops at a budget of ten', () => {
  const demo = rsaDemo(seededRandom('tiny budget'));
  expect(demo.recover(seededRandom('short'), 10)).toEqual({ ok: false, reason: 'budget', iterations: 10 });
});

test('runs again after a short attempt, counts both, then replaces the key', async () => {
  const first = seededRandom('rsa');
  const second = seededRandom('attack');
  const nextKey = seededRandom('case54');
  const draws = [first, first, second, second];
  const view = rsaPanel(size => (draws.shift() ?? nextKey)(size));
  const [run, fresh] = view.querySelectorAll('button');
  const original = view.querySelector('.setup')!.textContent;
  run!.click();
  await vi.waitFor(() => expect(view.querySelector('.recovered')?.textContent).toContain('34334'));
  fresh!.click();
  expect(view.querySelector('.setup')!.textContent).not.toBe(original);
  expect(view.querySelector('.recovered')?.textContent).toContain('14590');
});

test('a bounded run can end without falsely claiming recovery', () => {
  const view = rsaPanel(seededRandom('rsa'), 1);
  view.querySelector('button')!.click();
  expect(view.textContent).toContain('Budget reached');
  expect(view.textContent).not.toContain('4821');
});
