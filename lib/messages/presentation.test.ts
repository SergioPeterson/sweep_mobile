import { expect, test } from 'bun:test';
import { appendMessageQuickReply, getMessageQuickReplies, isOwnBookingMessage } from './presentation';

test('message quick replies are role-specific', () => {
  expect(getMessageQuickReplies('customer')).toContain('Key is under the mat');
  expect(getMessageQuickReplies('cleaner')).toContain("I'm on my way");
  expect(getMessageQuickReplies('admin')).toEqual([]);
});

test('appendMessageQuickReply preserves an existing draft', () => {
  expect(appendMessageQuickReply('Hello', 'See you tomorrow!')).toBe('Hello\nSee you tomorrow!');
  expect(appendMessageQuickReply('', 'See you tomorrow!')).toBe('See you tomorrow!');
});

test('isOwnBookingMessage distinguishes participants from admin inspection', () => {
  expect(isOwnBookingMessage('customer', 'cleaner-1', 'customer-1')).toBe(true);
  expect(isOwnBookingMessage('customer', 'cleaner-1', 'cleaner-1')).toBe(false);
  expect(isOwnBookingMessage('admin', 'customer-1', 'admin-1')).toBe(false);
});
