export interface MessageImageAsset {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
}

export interface MessageImageUploadDependencies {
  requestTicket: (input: { contentType: string; fileExtension: string; resource: 'message' }) => Promise<{ uploadUrl: string; publicUrl: string }>;
  fetch: typeof fetch;
}

export async function uploadMessageImage(
  asset: MessageImageAsset,
  dependencies: MessageImageUploadDependencies,
): Promise<string> {
  const contentType = asset.mimeType ?? 'image/jpeg';
  const source = asset.fileName ?? asset.uri;
  const extension = source.toLowerCase().match(/\.([a-z0-9]+)(?:\?|$)/)?.[1] ?? 'jpg';
  const ticket = await dependencies.requestTicket({ contentType, fileExtension: extension, resource: 'message' });
  const image = await dependencies.fetch(asset.uri);
  if (!image.ok) throw new Error('Could not read the selected image');
  const uploaded = await dependencies.fetch(ticket.uploadUrl, { method: 'PUT', headers: { 'Content-Type': contentType }, body: await image.blob() });
  if (!uploaded.ok) throw new Error('Failed to upload image');
  return ticket.publicUrl;
}
