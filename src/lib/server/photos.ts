/** Card photos, read from the Blob store Cardfolio writes them to (photos/<uuid>.<ext>). Dropfolio never writes photos. */
import { get } from '@vercel/blob';
import { SetupError } from './db';

export const PHOTO_NAME = /^[a-f0-9-]+\.(jpg|png|webp)$/;
export const photoContentType = (name: string) => (name.endsWith('.jpg') ? 'image/jpeg' : name.endsWith('.png') ? 'image/png' : 'image/webp');

export async function readPhoto(name: string): Promise<ReadableStream | null> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) throw new SetupError('Photo storage is not connected. Set BLOB_READ_WRITE_TOKEN (the same one Cardfolio uses).');
  const result = await get(`photos/${name}`, { access: process.env.BLOB_ACCESS === 'public' ? 'public' : 'private' });
  return result?.statusCode === 200 ? result.stream : null;
}
