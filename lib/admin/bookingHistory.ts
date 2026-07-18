export function formatBookingStatus(status: string | null): string {
  if (!status) return 'Created';
  return status.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function describeTransitionMetadata(metadata: unknown): string | null {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) return null;
  const values = metadata as Record<string, unknown>;
  const previous = typeof values.previousStartTime === 'string' ? values.previousStartTime : null;
  const next = typeof values.newStartTime === 'string' ? values.newStartTime : null;
  if (previous && next) {
    return `Moved from ${new Date(previous).toLocaleString()} to ${new Date(next).toLocaleString()}`;
  }
  return Object.entries(values)
    .filter(([, value]) => ['string', 'number', 'boolean'].includes(typeof value))
    .slice(0, 4)
    .map(([key, value]) => `${key.replaceAll('_', ' ')}: ${String(value)}`)
    .join(' · ') || null;
}
