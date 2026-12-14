import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { course } from '../src/content/course.ts';

test('the three links use the exact chapter and fragment from the facts', () => {
  const facts = readFileSync('docs/facts.md', 'utf8');
  const expected = [
    [course.nonce, 'Encryption 11', 'The course chapter: repeating a nonce'],
    [course.rsa, 'Encryption 09', 'The course chapter: RSA and key size'],
    [course.passwords, 'Encryption 08', 'The course chapter: salting and slow hashing'],
  ] as const;
  for (const [link, chapter, text] of expected) {
    const row = facts.split('\n').find(line => line.includes(chapter));
    expect(link.href).toBe(row?.split('|')[3]?.trim());
    expect(link.text).toBe(text);
    expect(Object.isFrozen(link)).toBe(true);
  }
  expect(Object.isFrozen(course)).toBe(true);
});
