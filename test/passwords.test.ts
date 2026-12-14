// @vitest-environment jsdom
import { webcrypto } from 'node:crypto';
import { afterEach, expect, test, vi } from 'vitest';
import { CANDIDATES, USERS } from '../src/lib/attacks/password-hash.ts';
import { seededRandom } from '../src/lib/random.ts';
import { passwordPanel, passwordDemo, saltedDemo, projection } from '../src/panels/passwords.ts';

afterEach(() => { vi.unstubAllGlobals(); });

test('all four unsalted results use the actual dictionary positions', () => {
  const records = passwordDemo();
  expect(records).toHaveLength(4);
  records.forEach(({ name, found, guesses }, index) => {
    const user = USERS[index]!;
    expect(name).toBe(user.name);
    expect(found).toBe(user.password);
    expect(guesses).toBe(CANDIDATES.indexOf(user.password) + 1);
  });
  expect(records[0]!.hash).toBe(records[2]!.hash);
});

test('separate salts change the shared hash and one timed guess scales to the whole list', async () => {
  vi.stubGlobal('crypto', webcrypto);
  const clock = vi.fn().mockReturnValueOnce(100).mockReturnValueOnce(400);
  const result = await saltedDemo(2, seededRandom('salts'), clock);
  expect(result.hashes).toHaveLength(4);
  expect(result.hashes[0]).not.toBe(result.hashes[2]);
  expect(clock).toHaveBeenCalledTimes(2);
  expect(result.ms).toBe(300);
  expect(projection(result.ms)).toEqual({ count: 1920, seconds: 576, duration: 'about 10 minutes' });
});

test('the default results and rerun list all guesses without repeating the benchmark', async () => {
  vi.stubGlobal('crypto', webcrypto);
  const clock = vi.fn().mockReturnValueOnce(50).mockReturnValueOnce(350);
  const panel = passwordPanel(2, seededRandom('panel'), clock);
  const output = panel.querySelector('.result')!;
  for (const record of passwordDemo()) {
    expect(output.textContent).toContain(record.found);
    expect(output.textContent).toContain(String(record.guesses));
  }
  output.replaceChildren();
  panel.querySelector('button')!.click();
  expect(output.textContent).toContain('river!');
  await vi.waitFor(() => expect(panel.textContent).toContain('about 10 minutes'));
  expect(panel.textContent).toContain('1,920');
  expect(panel.textContent).toContain('PBKDF2-HMAC-SHA256');
  expect(panel.textContent).toContain('300.00 ms');
  expect(clock).toHaveBeenCalledTimes(2);
});

test('a repeated salt cannot be displayed as a successful fix', async () => {
  vi.stubGlobal('crypto', webcrypto);
  const panel = passwordPanel(2, count => new Uint8Array(count));
  await vi.waitFor(() => expect(panel.textContent).toContain('Salt collision'));
  expect(panel.textContent).not.toContain('now have different hashes');
});

test('unavailable Web Crypto leaves the unsalted demo usable', async () => {
  vi.stubGlobal('crypto', {});
  const panel = passwordPanel(2, seededRandom('unavailable'));
  await vi.waitFor(() => expect(panel.textContent).toContain('Web Crypto'));
  expect(panel.textContent).toContain('lemon42');
});
