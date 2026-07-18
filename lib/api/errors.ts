export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (
    typeof error === 'object' &&
    error !== null &&
    'response' in error &&
    typeof error.response === 'object' &&
    error.response !== null &&
    'data' in error.response
  ) {
    const data = error.response.data as { error?: { message?: unknown } };
    if (typeof data.error?.message === 'string') {
      return data.error.message;
    }
  }
  return error instanceof Error && error.message ? error.message : fallback;
}
