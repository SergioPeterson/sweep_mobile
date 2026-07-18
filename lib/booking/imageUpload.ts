export interface MobileImageAsset {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
}

export type ImageUploadResource = 'profile' | 'dispute' | 'message';

export interface ImageUploadTicket {
  uploadUrl: string;
  publicUrl: string;
}

export interface ImageUploadDependencies {
  requestTicket: (input: {
    contentType: string;
    fileExtension: string;
    resource: ImageUploadResource;
  }) => Promise<ImageUploadTicket>;
  fetch: typeof fetch;
}

function getFileExtension(asset: MobileImageAsset): string {
  const source = asset.fileName ?? asset.uri;
  const match = source.toLowerCase().match(/\.([a-z0-9]+)(?:\?|$)/);
  return match?.[1] ?? 'jpg';
}

export async function uploadMobileImage(
  asset: MobileImageAsset,
  resource: ImageUploadResource,
  dependencies: ImageUploadDependencies,
): Promise<string> {
  const contentType = asset.mimeType ?? 'image/jpeg';
  const ticket = await dependencies.requestTicket({
    contentType,
    fileExtension: getFileExtension(asset),
    resource,
  });

  const imageResponse = await dependencies.fetch(asset.uri);
  if (!imageResponse.ok) {
    throw new Error('Could not read the selected image');
  }

  const uploadResponse = await dependencies.fetch(ticket.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': contentType },
    body: await imageResponse.blob(),
  });

  if (!uploadResponse.ok) {
    throw new Error('Failed to upload image');
  }

  return ticket.publicUrl;
}
