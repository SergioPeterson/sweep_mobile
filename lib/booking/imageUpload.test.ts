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

test('uploadMobileImage converts unsupported HEIC photos to JPEG before requesting a ticket', async () => {
  const requestTicket = mock(async () => ({
    uploadUrl: 'https://upload.test/property.jpg',
    publicUrl: 'https://cdn.test/property.jpg',
  }));
  const convertToJpeg = mock(async () => ({
    uri: 'file:///tmp/converted.jpg',
    fileName: 'converted.jpg',
    mimeType: 'image/jpeg',
  }));
  const fetchMock = mock(async (input: string | URL | Request) =>
    String(input).startsWith('file:')
      ? new Response(new Blob(['jpeg-bytes'], { type: 'image/jpeg' }))
      : new Response(null, { status: 200 }),
  );

  await expect(
    uploadMobileImage(
      {
        uri: 'file:///tmp/iphone-photo.heic',
        fileName: 'iphone-photo.heic',
        mimeType: 'image/heic',
      },
      'profile',
      {
        requestTicket,
        fetch: fetchMock as unknown as typeof fetch,
        convertToJpeg,
      },
    ),
  ).resolves.toBe('https://cdn.test/property.jpg');

  expect(convertToJpeg).toHaveBeenCalledTimes(1);
  expect(requestTicket).toHaveBeenCalledWith({
    contentType: 'image/jpeg',
    fileExtension: 'jpg',
    resource: 'profile',
  });
});

test('uploadMobileImage infers HEIF from the filename when the picker omits MIME type', async () => {
  const requestTicket = mock(async () => ({
    uploadUrl: 'https://upload.test/photo.jpg',
    publicUrl: 'https://cdn.test/photo.jpg',
  }));
  const convertToJpeg = mock(async () => ({
    uri: 'file:///tmp/converted.jpg',
    fileName: 'converted.jpg',
    mimeType: 'image/jpeg',
  }));
  const fetchMock = mock(async (input: string | URL | Request) =>
    String(input).startsWith('file:')
      ? new Response(new Blob(['jpeg']))
      : new Response(null, { status: 200 }),
  );

  await uploadMobileImage(
    { uri: 'file:///tmp/IMG_1001.HEIF', fileName: null, mimeType: null },
    'message',
    {
      requestTicket,
      fetch: fetchMock as unknown as typeof fetch,
      convertToJpeg,
    },
  );

  expect(convertToJpeg).toHaveBeenCalledTimes(1);
  expect(requestTicket).toHaveBeenCalledWith({
    contentType: 'image/jpeg',
    fileExtension: 'jpg',
    resource: 'message',
  });
});
