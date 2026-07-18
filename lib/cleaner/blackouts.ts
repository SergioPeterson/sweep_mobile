import type { CleanerBlackout } from '../api/cleaners';

export function buildHourlyBlackout(date: Date, hour: number) {
  const start = new Date(date);
  start.setHours(hour, 0, 0, 0);
  const end = new Date(start);
  end.setHours(hour + 1);
  return { startTime: start.toISOString(), endTime: end.toISOString() };
}

export function findHourlyBlackout(
  blackouts: CleanerBlackout[],
  date: Date,
  hour: number,
): CleanerBlackout | undefined {
  return blackouts.find((blackout) => {
    const start = new Date(blackout.startTime);
    return start.toDateString() === date.toDateString() && start.getHours() === hour;
  });
}
