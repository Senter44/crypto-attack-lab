import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

test('the stylesheet provides focus, wrapping, narrow layouts and motion preferences', () => {
  const css = readFileSync('src/page.css', 'utf8');
  expect(css).toMatch(/:focus-visible\s*\{[^}]*outline:/);
  expect(css).toContain('overflow-wrap: anywhere');
  expect(css).toContain('white-space: pre-wrap');
  expect(css).toContain('max-width:');
  expect(css).toContain('prefers-reduced-motion: no-preference');
  expect(css).not.toMatch(/transition:\s*all|@import|url\(/);
});
