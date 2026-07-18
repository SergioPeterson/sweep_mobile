import { expect, test } from 'bun:test';
import { serializeAvailabilitySlots, toggleAvailabilitySlot } from './schedule';

test('serializes the freshly toggled availability state instead of the previous render', () => {
  const initial = { monday: new Map([[9, 'available' as const]]) };
  const updated = toggleAvailabilitySlot(initial, 'monday', 10, 'available');

  expect(serializeAvailabilitySlots(updated).monday).toEqual([
    { start: '09:00', end: '11:00' },
  ]);
  expect(serializeAvailabilitySlots(initial).monday).toEqual([
    { start: '09:00', end: '10:00' },
  ]);
});
