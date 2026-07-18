import { apiClient } from './client';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import {
  uploadMobileImage,
  type ImageUploadResource,
  type ImageUploadTicket,
  type MobileImageAsset,
  getMobileImageContentType,
} from '../booking/imageUpload';

const SUPPORTED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export async function normalizeUploadAsset(asset: MobileImageAsset): Promise<MobileImageAsset> {
  const contentType = getMobileImageContentType(asset);
  if (SUPPORTED_IMAGE_TYPES.has(contentType)) return asset;
  const converted = await manipulateAsync(asset.uri, [], {
    compress: 0.85,
    format: SaveFormat.JPEG,
  });
  return { uri: converted.uri, fileName: 'upload.jpg', mimeType: 'image/jpeg' };
}

export async function uploadImage(
  asset: MobileImageAsset,
  resource: ImageUploadResource = 'profile',
): Promise<string> {
  return uploadMobileImage(asset, resource, {
    requestTicket: async (input) => {
      const response = await apiClient.post<ImageUploadTicket>(
        '/uploads/presigned-url',
        input,
      );
      return response.data;
    },
    fetch,
		convertToJpeg: normalizeUploadAsset,
  });
}
