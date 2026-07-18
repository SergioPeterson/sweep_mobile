import { apiClient } from './client';
import type { MobileImageAsset } from '../booking/imageUpload';
import { getProfilePhotoExtension } from '../profilePhoto';
import { normalizeUploadAsset } from './uploads';

export async function uploadProfilePhoto(asset: MobileImageAsset): Promise<string> {
  const uploadAsset = await normalizeUploadAsset(asset);
  const contentType = uploadAsset.mimeType ?? 'image/jpeg';
  const ticket = await apiClient.post('/user/profile/photo/upload-url', {
    contentType,
    fileExtension: getProfilePhotoExtension(uploadAsset.fileName),
  });
  const imageResponse = await fetch(uploadAsset.uri);
  if (!imageResponse.ok) throw new Error('Could not read the selected photo');
  const uploadResponse = await fetch(ticket.data.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': contentType },
    body: await imageResponse.blob(),
  });
  if (!uploadResponse.ok) throw new Error('Could not upload the selected photo');
  const confirmation = await apiClient.post('/user/profile/photo/confirm', { key: ticket.data.key });
  return confirmation.data.profileImageUrl;
}
