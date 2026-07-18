import { describe, expect, test } from 'bun:test';
import { buildDefaultCleaningChecklist } from './property';
import {
  buildChecklistCompletion,
  getActiveChecklistRooms,
  validateChecklistCompletion,
} from './checklist';

describe('cleaner checklist completion', () => {
  test('omits rooms the customer marked to skip', () => {
    const checklist = buildDefaultCleaningChecklist();
    checklist.rooms = checklist.rooms.map((room) => room.roomKey === 'other' ? { ...room, priority: 'skip' } : room);
    expect(getActiveChecklistRooms(checklist).map((room) => room.roomKey)).not.toContain('other');
  });

  test('starts with every active task checked', () => {
    const checklist = buildDefaultCleaningChecklist();
    const completion = buildChecklistCompletion(checklist);
    expect(completion.rooms.flatMap((room) => room.tasks).every((task) => task.completed)).toBe(true);
    expect(validateChecklistCompletion(checklist, completion)).toBeNull();
  });

  test('requires a note for unfinished work', () => {
    const checklist = buildDefaultCleaningChecklist();
    const completion = buildChecklistCompletion(checklist);
    completion.rooms[0].tasks[0].completed = false;
    expect(validateChecklistCompletion(checklist, completion)).toContain('note');
    completion.rooms[0].tasks[0].note = 'Customer asked me to leave this untouched.';
    expect(validateChecklistCompletion(checklist, completion)).toBeNull();
  });
});
