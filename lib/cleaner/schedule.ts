import { DAY_LABELS, type DayKey, type TimeRange } from './onboarding';

export type AvailabilitySlotMode = 'available' | 'blocked';
export type AvailabilitySlotMap = Record<string, Map<number, AvailabilitySlotMode>>;

export function toggleAvailabilitySlot(
  schedule: AvailabilitySlotMap,
  dayKey: DayKey,
  hour: number,
  mode: AvailabilitySlotMode,
): AvailabilitySlotMap {
  const dayMap = new Map(schedule[dayKey] ?? new Map());
  if (dayMap.get(hour) === mode) dayMap.delete(hour);
  else dayMap.set(hour, mode);
  return { ...schedule, [dayKey]: dayMap };
}

export function serializeAvailabilitySlots(
  schedule: AvailabilitySlotMap,
): Record<DayKey, TimeRange[]> {
  return Object.fromEntries(
    DAY_LABELS.map(({ key }) => {
      const hours = Array.from(schedule[key]?.entries() ?? [])
        .filter(([, mode]) => mode === 'available')
        .map(([hour]) => hour)
        .sort((a, b) => a - b);
      const ranges: TimeRange[] = [];
      let start: number | null = null;
      let previous: number | null = null;
      for (const hour of hours) {
        if (start === null || previous === null || hour !== previous + 1) {
          if (start !== null && previous !== null) {
            ranges.push({
              start: `${String(start).padStart(2, '0')}:00`,
              end: `${String(previous + 1).padStart(2, '0')}:00`,
            });
          }
          start = hour;
        }
        previous = hour;
      }
      if (start !== null && previous !== null) {
        ranges.push({
          start: `${String(start).padStart(2, '0')}:00`,
          end: `${String(previous + 1).padStart(2, '0')}:00`,
        });
      }
      return [key, ranges];
    }),
  ) as Record<DayKey, TimeRange[]>;
}
