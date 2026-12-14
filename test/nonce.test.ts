// @vitest-environment jsdom
import { expect, test } from 'vitest';
import { noncePanel, walletDemo } from '../src/panels/nonce.ts';
import { N } from '../src/lib/math/field.ts';
import { randomBelow, seededRandom } from '../src/lib/random.ts';
import { shortHex } from '../src/format.ts';

test('the rendered demo recovers the seeded wallet, but the fixed pair rejects recovery', () => {
  const panel = noncePanel();
  const demo = walletDemo();
  const d = randomBelow(N - 1n, seededRandom('wallet')) + 1n;
  const k = randomBelow(N - 1n, seededRandom('nonce')) + 1n;
  expect(demo.d).toBe(d);
  expect(demo.broken.first.r).toBe(demo.broken.second.r);
  expect(demo.broken.recover()).toMatchObject({ ok: true, d, k });
  expect(demo.fixed.first.r).not.toBe(demo.fixed.second.r);
  expect(demo.fixed.recover()).toEqual({ ok: false, reason: 'different-r' });
  expect(panel.querySelector('.recovered')?.textContent).toContain(shortHex(d));
  expect(panel.querySelector('.recovered')?.textContent).toContain(shortHex(k));
  for (const n of [demo.z1, demo.z2, demo.broken.first.r, demo.broken.first.s, demo.broken.second.s]) {
    expect(panel.querySelector('.setup')?.textContent).toContain(shortHex(n));
  }
  expect(panel.textContent).toContain('Recovered key matches the wallet: ✓ yes');
  expect(panel.textContent).toContain('The fix holds: nothing recovered');
  expect(panel.textContent).toContain('different-r');
});

test('break reruns the same case and new wallet signs both messages with fresh values', () => {
  const panel = noncePanel(seededRandom('next'));
  const [run, fresh] = panel.querySelectorAll('button');
  const result = panel.querySelector('.result')!;
  const initial = result.textContent;
  result.replaceChildren();
  run!.click();
  expect(result.textContent).toBe(initial);
  fresh!.click();
  expect(result.textContent).not.toBe(initial);
  expect(result.textContent).toContain(shortHex(walletDemo(seededRandom('next')).d));
  expect(panel.textContent).toContain('r₁ = r₂');
  expect(panel.textContent).toContain('r₁ ≠ r₂');
});
