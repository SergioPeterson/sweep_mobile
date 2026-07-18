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
  convertToJpeg?: (asset: MobileImageAsset) => Promise<MobileImageAsset>;
}

const SUPPORTED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function getFileExtension(asset: MobileImageAsset): string {
  const source = asset.fileName ?? asset.uri;
  const match = source.toLowerCase().match(/\.([a-z0-9]+)(?:\?|$)/);
  return match?.[1] ?? 'jpg';
}

export function getMobileImageContentType(asset: MobileImageAsset): string {
  if (asset.mimeType) return asset.mimeType.toLowerCase();
  const extension = getFileExtension(asset);
  if (extension === 'heic' || extension === 'heif') return `image/${extension}`;
  if (extension === 'png') return 'image/png';
  if (extension === 'webp') return 'image/webp';
  return 'image/jpeg';
}

export async function uploadMobileImage(
  asset: MobileImageAsset,
  resource: ImageUploadResource,
  dependencies: ImageUploadDependencies,
): Promise<string> {
	let uploadAsset = asset;
	const sourceType = getMobileImageContentType(asset);
	if (!SUPPORTED_IMAGE_TYPES.has(sourceType)) {
		if (!dependencies.convertToJpeg) {
			throw new Error('This photo format must be converted to JPEG before upload');
		}
		uploadAsset = await dependencies.convertToJpeg(asset);
	}
	const contentType = uploadAsset.mimeType ?? 'image/jpeg';
  const ticket = await dependencies.requestTicket({
    contentType,
    fileExtension: getFileExtension(uploadAsset),
    resource,
  });

  const imageResponse = await dependencies.fetch(uploadAsset.uri);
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
