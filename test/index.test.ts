import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

test('the static entry point loads local assets under the requested policy', () => {
  const html = readFileSync('index.html', 'utf8');
  const policy = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; " +
    "object-src 'none'; base-uri 'self'";
  expect(html).toContain('http-equiv="Content-Security-Policy"');
  expect(html.replace(/\s+/g, ' ')).toContain('content="' + policy + '"');
  expect(html).toContain('Break it yourself: three crypto mistakes and their fixes');
  expect(html).toContain('width=device-width');
  expect(html).toContain('href="./src/page.css"');
  expect(html).toContain('src="./src/main.ts"');
});
