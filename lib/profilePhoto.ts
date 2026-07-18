export function getProfilePhotoExtension(fileName: string | null | undefined): string {
  const match = fileName?.toLowerCase().match(/\.([a-z0-9]+)$/);
  return match?.[1] ?? 'jpg';
}
