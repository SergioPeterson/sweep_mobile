export function parseReferralCode(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;

  const normalized = value.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 32);
  return normalized || undefined;
}

export function parseReferralCodeFromUrl(url: string | null): string | undefined {
  if (!url) return undefined;

  try {
    return parseReferralCode(new URL(url).searchParams.get('ref'));
  } catch {
    return undefined;
  }
}
