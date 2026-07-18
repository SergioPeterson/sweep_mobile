import { expect, test } from 'bun:test';
import { getApiErrorMessage } from './errors';

test('getApiErrorMessage prefers a structured backend message', () => {
  expect(
    getApiErrorMessage(
      { response: { data: { error: { message: 'Tip window expired' } } } },
      'Fallback',
    ),
  ).toBe('Tip window expired');
});

test('getApiErrorMessage falls back through Error and default messages', () => {
  expect(getApiErrorMessage(new Error('Network unavailable'), 'Fallback')).toBe(
    'Network unavailable',
  );
  expect(getApiErrorMessage({}, 'Fallback')).toBe('Fallback');
});
