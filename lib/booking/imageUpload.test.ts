import { expect, mock, test } from 'bun:test';
import { uploadMobileImage } from './imageUpload';

test('uploadMobileImage requests a scoped ticket and uploads selected bytes', async () => {
  const requestTicket = mock(async () => ({
    uploadUrl: 'https://upload.test/dispute.jpg',
    publicUrl: 'https://cdn.test/dispute.jpg',
  }));
  const fetchMock = mock(async (input: string | URL | Request) =>
    String(input).startsWith('file:')
      ? new Response(new Blob(['image-bytes'], { type: 'image/jpeg' }))
      : new Response(null, { status: 200 }),
  );

  await expect(
    uploadMobileImage(
      {
        uri: 'file:///tmp/damage-photo.jpg',
        fileName: 'damage-photo.jpg',
        mimeType: 'image/jpeg',
      },
      'dispute',
      { requestTicket, fetch: fetchMock as unknown as typeof fetch },
    ),
  ).resolves.toBe('https://cdn.test/dispute.jpg');

  expect(requestTicket).toHaveBeenCalledWith({
    contentType: 'image/jpeg',
    fileExtension: 'jpg',
    resource: 'dispute',
  });
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

test('uploadMobileImage rejects an unsuccessful object-store upload', async () => {
  const fetchMock = mock(async (input: string | URL | Request) =>
    String(input).startsWith('file:')
      ? new Response(new Blob(['image-bytes']))
      : new Response(null, { status: 500 }),
  );

  await expect(
    uploadMobileImage(
      { uri: 'file:///tmp/damage-photo.webp' },
      'dispute',
      {
        requestTicket: async () => ({
          uploadUrl: 'https://upload.test/dispute.webp',
          publicUrl: 'https://cdn.test/dispute.webp',
        }),
        fetch: fetchMock as unknown as typeof fetch,
      },
    ),
  ).rejects.toThrow('Failed to upload image');
});
