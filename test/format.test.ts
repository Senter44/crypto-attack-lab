import { expect, test } from 'vitest';
import { decise, humanTime, projectCrackSeconds, shortHex } from '../src/format.ts';

test('hex is lowercase and only elides digits after twenty', () => {
  expect(shortHex(0x1fn)).toBe('0x1f');
  expect(shortHex(0xABCDEF12345600000000n)).toBe('0xabcdef12345600000000');
  expect(shortHex(0x123456789abcd01234567n)).toBe('0x123456789abc…01234567');
  expect(shortHex(0x934b1ea10a4b3c1757e2b0c017d0b6143ce3c9a7e6a4a49860d7a6ab210ee3d8n))
    .toBe('0x934b1ea10a4b…210ee3d8');
});

test('decimals have fixed precision', () => {
  expect(decise(0.3334, 3)).toBe('0.333');
  expect(decise(1, 2)).toBe('1.00');
});

test('the projection converts milliseconds to seconds and rejects invalid inputs', () => {
  expect(projectCrackSeconds(300, 1920)).toBe(576);
  expect(projectCrackSeconds(0, 1920)).toBe(0);
  for (const invalid of [-1, NaN, Infinity, -Infinity]) {
    expect(() => projectCrackSeconds(invalid, 1)).toThrow(RangeError);
    expect(() => projectCrackSeconds(1, invalid)).toThrow(RangeError);
  }
});

test('duration thresholds use the original seconds before rounding', () => {
  expect(humanTime(0.4)).toBe('under a second');
  expect(humanTime(1)).toBe('1 second');
  expect(humanTime(45)).toBe('45 seconds');
  expect(humanTime(59.8)).toBe('60 seconds');
  expect(humanTime(60)).toBe('about 1 minute');
  expect(humanTime(576)).toBe('about 10 minutes');
  expect(humanTime(3600)).toBe('about 1 hour');
  expect(humanTime(7200)).toBe('about 2 hours');
  expect(humanTime(86400)).toBe('about 1 day');
  expect(humanTime(140000)).toBe('about 2 days');
});
