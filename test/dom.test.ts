// @vitest-environment jsdom
import { expect, test, vi } from 'vitest';
import { anchor, box, button, el, live, snippet, svg, values } from '../src/dom.ts';

test('text stays literal, including highlighted lines in code', () => {
  const sample = 'a < b && b > c';
  const node = box('sample', el('p', sample), snippet([sample, 'test()'], 1));
  expect(node.className).toBe('sample');
  expect(node.querySelector('p')?.textContent).toBe(sample);
  expect(node.querySelector('pre > code')?.textContent).toBe(sample + '\ntest()');
  expect(node.querySelector('mark')?.textContent).toBe('test()');
});

test('controls use native button semantics and protect external links', () => {
  const action = vi.fn();
  const control = button('Break it', action);
  expect(control.type).toBe('button');
  expect(control.tabIndex).toBe(0);
  control.click();
  expect(action).toHaveBeenCalledOnce();
  expect(anchor('Top', '#top').rel).toBe('');
  expect(anchor('Course', 'https://example.org').rel).toBe('noopener noreferrer');
});

test('polite regions, labelled values and decorative vector paths', () => {
  const region = live('result');
  region.append(values(['d', '123']));
  expect(region.getAttribute('aria-live')).toBe('polite');
  expect(region.querySelector('dt')?.textContent).toBe('d');
  expect(region.querySelector('dd')?.textContent).toBe('123');
  const icon = svg('0 0 10 10', ['M0 0L1 1', 'line']);
  expect(icon.getAttribute('aria-hidden')).toBe('true');
  expect(icon.querySelector('path')?.namespaceURI).toBe('http://www.w3.org/2000/svg');
});
