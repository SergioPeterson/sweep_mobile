export function resolveExpoProjectId(values: {
  easProjectId?: unknown;
  extraProjectId?: unknown;
}): string | undefined {
  if (typeof values.easProjectId === 'string' && values.easProjectId.trim()) {
    return values.easProjectId.trim();
  }
  if (typeof values.extraProjectId === 'string' && values.extraProjectId.trim()) {
    return values.extraProjectId.trim();
  }
  return undefined;
}
