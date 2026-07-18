import type {
  CleaningChecklist,
  CleaningRoomKey,
} from './property';

export interface CleaningChecklistCompletion {
  version: 1;
  rooms: Array<{
    roomKey: CleaningRoomKey;
    tasks: Array<{
      taskKey: string;
      completed: boolean;
      note?: string | null;
    }>;
  }>;
}

export const CLEANING_CHECKLIST_TEMPLATE: Array<{
  roomKey: CleaningRoomKey;
  label: string;
  tasks: Array<{ taskKey: string; label: string }>;
}> = [
  { roomKey: 'kitchen', label: 'Kitchen', tasks: [
    { taskKey: 'counters', label: 'Counters' },
    { taskKey: 'stovetop', label: 'Stovetop' },
    { taskKey: 'oven', label: 'Oven' },
    { taskKey: 'fridge_exterior', label: 'Fridge exterior' },
    { taskKey: 'dishes', label: 'Dishes' },
    { taskKey: 'floor', label: 'Floor' },
  ] },
  { roomKey: 'bathrooms', label: 'Bathrooms', tasks: [
    { taskKey: 'toilet', label: 'Toilet' },
    { taskKey: 'shower_tub', label: 'Shower / tub' },
    { taskKey: 'sink', label: 'Sink' },
    { taskKey: 'mirrors', label: 'Mirrors' },
    { taskKey: 'floor', label: 'Floor' },
  ] },
  { roomKey: 'bedrooms', label: 'Bedrooms', tasks: [
    { taskKey: 'make_beds', label: 'Make beds' },
    { taskKey: 'dust', label: 'Dust' },
    { taskKey: 'vacuum', label: 'Vacuum' },
    { taskKey: 'organize', label: 'Organize' },
  ] },
  { roomKey: 'living_areas', label: 'Living areas', tasks: [
    { taskKey: 'vacuum_mop', label: 'Vacuum / mop' },
    { taskKey: 'dust_surfaces', label: 'Dust surfaces' },
    { taskKey: 'organize', label: 'Organize' },
  ] },
  { roomKey: 'other', label: 'Other', tasks: [
    { taskKey: 'laundry', label: 'Laundry' },
    { taskKey: 'inside_fridge', label: 'Inside fridge' },
    { taskKey: 'inside_oven', label: 'Inside oven' },
    { taskKey: 'windows', label: 'Windows' },
    { taskKey: 'baseboards', label: 'Baseboards' },
  ] },
];

export function getActiveChecklistRooms(checklist: CleaningChecklist) {
  const priorityByRoom = new Map(checklist.rooms.map((room) => [room.roomKey, room.priority]));
  return CLEANING_CHECKLIST_TEMPLATE
    .filter((room) => priorityByRoom.get(room.roomKey) !== 'skip')
    .map((room) => ({ ...room, priority: priorityByRoom.get(room.roomKey) ?? 'standard' }));
}

export function buildChecklistCompletion(checklist: CleaningChecklist): CleaningChecklistCompletion {
  return {
    version: 1,
    rooms: getActiveChecklistRooms(checklist).map((room) => ({
      roomKey: room.roomKey,
      tasks: room.tasks.map((task) => ({ taskKey: task.taskKey, completed: true, note: '' })),
    })),
  };
}

export function validateChecklistCompletion(
  checklist: CleaningChecklist | null | undefined,
  completion: CleaningChecklistCompletion | null | undefined,
): string | null {
  if (!checklist) return null;
  if (!completion) return 'Complete the checklist before finishing the job.';

  for (const room of getActiveChecklistRooms(checklist)) {
    const completedRoom = completion.rooms.find((entry) => entry.roomKey === room.roomKey);
    if (!completedRoom) return 'Complete the checklist before finishing the job.';
    for (const task of room.tasks) {
      const completedTask = completedRoom.tasks.find((entry) => entry.taskKey === task.taskKey);
      if (!completedTask) return 'Complete the checklist before finishing the job.';
      if (!completedTask.completed && !(completedTask.note ?? '').trim()) {
        return 'Add a note for every unfinished task.';
      }
    }
  }
  return null;
}
