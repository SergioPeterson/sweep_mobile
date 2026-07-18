import { expect, mock, test } from 'bun:test';
import { uploadMessageImage } from './imageUpload';

test('uploadMessageImage uploads a selected photo with a message-scoped ticket', async () => {
  const requestTicket = mock(async () => ({ uploadUrl: 'https://upload.test/message.webp', publicUrl: 'https://cdn.test/message.webp' }));
  const fetchMock = mock(async (input: string | URL | Request) => String(input).startsWith('file:') ? new Response(new Blob(['photo'])) : new Response(null, { status: 200 }));
  await expect(uploadMessageImage({ uri: 'file:///photo.webp', mimeType: 'image/webp' }, { requestTicket, fetch: fetchMock as unknown as typeof fetch })).resolves.toBe('https://cdn.test/message.webp');
  expect(requestTicket).toHaveBeenCalledWith({ contentType: 'image/webp', fileExtension: 'webp', resource: 'message' });
});
