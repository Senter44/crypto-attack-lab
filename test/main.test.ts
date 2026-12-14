// @vitest-environment jsdom
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { seededRandom } from '../src/lib/random.ts';

const rounds: number[] = [];
async function deriveBits(params: Pbkdf2Params) {
  rounds.push(params.iterations);
  return new Uint8Array(params.salt as Uint8Array).buffer;
}

beforeAll(async () => {
  const random = seededRandom('test page');
  vi.stubGlobal('crypto', {
    getRandomValues: (bytes: Uint8Array) => bytes.set(random(bytes.length)),
    subtle: { importKey: async () => ({}), deriveBits },
  });
  await import('../src/main.ts');
});

afterAll(() => { vi.unstubAllGlobals(); });

test('the page builds the header, anchors, labelled panels and footer', () => {
  const links = document.querySelectorAll('nav[aria-label="Panels"] a');
  expect(Array.from(links, a => a.getAttribute('href'))).toEqual(['#nonce', '#rsa', '#passwords']);
  expect(document.querySelector('header #top h1')?.textContent)
    .toBe('Break it yourself: three crypto mistakes and their fixes');
  expect(document.body.textContent).toContain(
    'Three small mistakes. Each one hands over the secret. Each one has a known fix.',
  );
  expect(document.body.textContent).toContain(
    'Every key and password here is made up by the page. Nothing touches real keys, real wallets ' +
    'or real password lists.',
  );
  expect(document.querySelector('footer')?.textContent).toContain(
    'Built with OpenAI Codex. The two attack steps and this review by Claude.',
  );
  expect(document.querySelector('footer a')?.getAttribute('href')).toBe('#top');
  expect(document.querySelector('footer a')?.textContent).toBe('Back to top');
});

test('all three examples have live results on load, keyboard controls and one chapter each', () => {
  const panels = document.querySelectorAll('main section');
  expect(Array.from(panels, p => p.id)).toEqual(['nonce', 'rsa', 'passwords']);
  for (const section of panels) {
    expect(section.getAttribute('aria-labelledby')).toBe(section.querySelector('h2')?.id);
    expect(section.querySelector('pre > code')?.textContent).toBeTruthy();
    expect(section.querySelector('[aria-live="polite"] .recovered')?.textContent).toBeTruthy();
    expect(section.querySelector('button')?.textContent).toBe('Break it');
    expect(section.querySelector('a')?.rel).toBe('noopener noreferrer');
  }
  expect(document.querySelectorAll('button[type="button"]')).toHaveLength(5);
  expect(document.querySelectorAll('input, form, textarea')).toHaveLength(0);
});

test('the page requests four records and just one timed guess at the configured cost', async () => {
  await vi.waitFor(() => expect(document.querySelector('.estimate')).toBeTruthy());
  expect(rounds).toEqual([600_000, 600_000, 600_000, 600_000, 600_000]);
});
