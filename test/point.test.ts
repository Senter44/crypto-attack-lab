import { expect, test } from 'vitest';
import { N, P } from '../src/lib/math/field.ts';
import {
  add, double, equals, G, INFINITY, isOnCurve, multiply, negate, point,
} from '../src/lib/math/point.ts';

test('finite points require canonical coordinates on secp256k1', () => {
  expect(Object.isFrozen(G)).toBe(true);
  expect(isOnCurve(G)).toBe(true);
  expect(() => point(G.x + P, G.y)).toThrow(RangeError);
  expect(() => point(-1n, G.y)).toThrow(RangeError);
  expect(() => point(G.x, -1n)).toThrow(RangeError);
  expect(() => point(G.x, P)).toThrow(RangeError);
  expect(() => point(0n, 0n)).toThrow(RangeError);
});

test('infinity is the identity', () => {
  expect(isOnCurve(INFINITY)).toBe(true);
  expect(Object.isFrozen(INFINITY)).toBe(true);
  expect(equals(INFINITY, G)).toBe(false);
  expect(equals(add(G, negate(G)), INFINITY)).toBe(true);
  expect(add(INFINITY, G)).toEqual(G);
  expect(add(G, INFINITY)).toEqual(G);
  expect(negate(INFINITY)).toEqual(INFINITY);
  expect(double(INFINITY)).toEqual(INFINITY);
  expect(multiply(1n, INFINITY)).toEqual(INFINITY);
});

test('Jacobian multiplication agrees with affine arithmetic', () => {
  expect(add(G, G)).toEqual(double(G));
  expect(multiply(2n, G)).toEqual(double(G));
  expect(multiply(3n, G)).toEqual(add(G, double(G)));
  expect(equals(multiply(37n, multiply(7n, G)), multiply(259n, G))).toBe(true);
  expect(equals(G, negate(G))).toBe(false);
  expect(multiply(N - 1n, G)).toEqual(negate(G));
  expect(multiply(-1n, G)).toEqual(negate(G));
  expect(multiply(N, G)).toEqual(INFINITY);
});
