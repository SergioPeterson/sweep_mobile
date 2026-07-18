import type { MobileImageAsset } from '../booking/imageUpload';
import { uploadImage } from './uploads';

export async function uploadBookingMessageImage(asset: MobileImageAsset): Promise<string> {
  return uploadImage(asset, 'message');
}
