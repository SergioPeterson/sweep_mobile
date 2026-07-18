import { apiClient } from './client';
import { uploadMessageImage, type MessageImageAsset } from '../messages/imageUpload';

export async function uploadBookingMessageImage(asset: MessageImageAsset): Promise<string> {
  return uploadMessageImage(asset, {
    requestTicket: async (input) => {
      const response = await apiClient.post('/uploads/presigned-url', input);
      return response.data;
    },
    fetch,
  });
}
