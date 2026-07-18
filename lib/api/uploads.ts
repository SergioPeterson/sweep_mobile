import { apiClient } from './client';
import {
  uploadMobileImage,
  type ImageUploadResource,
  type ImageUploadTicket,
  type MobileImageAsset,
} from '../booking/imageUpload';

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
  });
}
