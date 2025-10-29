// Do not delete this file before iteration 3
import { echo } from './echo';
import { ErrorObject } from './interfaces';

/**
 * @fileoverview
 * Unit tests for the echo function.
 * Ensures that echo returns the input value for valid inputs,
 * and returns an ErrorObject when the input is an object with { echo: 'echo' }.
 */

test('Test successful echo', () => {
  let result = echo('1') as string;
  expect(result).toBe('1');

  result = echo('abc') as string;
  expect(result).toBe('abc');
});

test('Test invalid echo', () => {
  const res = echo({ echo: 'echo' }) as ErrorObject;

  expect(res).toStrictEqual({
    error: 'INVALID_ECHO',
    message: expect.any(String)
  });
});
