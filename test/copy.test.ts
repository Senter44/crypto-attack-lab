import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import * as copy from '../src/content/copy.ts';

test('the six sentences match the approved wording verbatim', () => {
  expect(copy.nonceStory).toBe(
    'In December 2010, people recovered the PlayStation 3 signing key because it signed with the ' +
    'same secret number every time.',
  );
  expect(copy.nonceStory2).toBe(
    'In August 2013, a weak random number generator on Android let thieves take Bitcoin from ' +
    'wallets the same way.',
  );
  expect(copy.nonceFix).toBe(
    'RFC 6979 builds the secret number from the private key and the message, so two signatures never ' +
    'share one.',
  );
  expect(copy.rsaSize).toBe(
    'A 2048-bit RSA key has about 112 bits of security; a 1024-bit key has 80 bits or less.',
  );
  expect(copy.rsaReal).toBe(
    'The largest RSA number factored in public, RSA-250, is 829 bits, and a team finished it in 2020.',
  );
  expect(copy.passwordFix).toBe(
    'OWASP says to give every password its own salt and to use a slow function; for PBKDF2 it ' +
    'recommends 600,000 rounds.',
  );
  expect(copy.toySecrets).toEqual(['4821', '7310', 'home']);
  expect(Object.isFrozen(copy.toySecrets)).toBe(true);
});

test('dates, names and numbers trace to the facts and prohibited claims are absent', () => {
  const facts = readFileSync('docs/facts.md', 'utf8');
  const source = readFileSync('src/content/copy.ts', 'utf8');
  for (const term of [
    'December 2010', 'PlayStation 3', 'August 2013', 'Android', 'Bitcoin', 'RFC 6979',
    '2048', '112', '1024', '80', '829', 'RSA-250', '2020', 'OWASP', 'PBKDF2', '600,000',
  ]) {
    expect(facts).toContain(term);
    expect(source).toContain(term);
  }
  expect(source).not.toMatch(/GPU|graphics card|hardware|per second|best|safe for|real keys/i);
});
