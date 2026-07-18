export function buildUpcomingRescheduleDates(count: number = 10, now: Date = new Date()): string[] {
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(now);
    date.setDate(now.getDate() + index + 1);
    return date.toISOString().slice(0, 10);
  });
}

export function getRescheduleWarning(
  startTime: string,
  rescheduleCount: number,
  now: number = Date.now(),
): string | null {
  const hoursUntilBooking = (new Date(startTime).getTime() - now) / 3_600_000;
  if (hoursUntilBooking >= 24) return null;
  return rescheduleCount === 0
    ? 'This change is within 24 hours, but your first late reschedule is still free.'
    : 'This change is within 24 hours. Double-check the new time before confirming.';
}

export function formatRescheduleDate(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}
