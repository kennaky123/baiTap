import fs from 'fs';
import path from 'path';
import { UPLOAD_DIR } from '../config/upload.config';

const SAFE_FILENAME_REGEX = /^[a-zA-Z0-9_-]+\.[a-z0-9]+$/;

/**
 * Validates that the filename has no path separators or unexpected characters.
 */
export function isSafeFilename(filename: string): boolean {
  return SAFE_FILENAME_REGEX.test(filename) && path.basename(filename) === filename;
}

/**
 * Resolves a filename inside UPLOAD_DIR and prevents path traversal.
 */
export function resolveSafeUploadPath(filename: string): string | null {
  if (!isSafeFilename(filename)) {
    return null;
  }
  const resolved = path.resolve(UPLOAD_DIR, filename);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

/**
 * Inspects file magic bytes (signatures) to detect spoofed extensions or MIME types.
 */
export async function verifyMagicBytes(filePath: string, ext: string): Promise<boolean> {
  const handle = await fs.promises.open(filePath, 'r');
  try {
    const buffer = Buffer.alloc(512);
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
    if (bytesRead === 0) {
      return false;
    }

    const slice = buffer.subarray(0, bytesRead);
    const normalizedExt = ext.toLowerCase();

    switch (normalizedExt) {
      case '.jpg':
      case '.jpeg':
        return bytesRead >= 3 && slice[0] === 0xff && slice[1] === 0xd8 && slice[2] === 0xff;

      case '.png':
        return (
          bytesRead >= 8 &&
          slice[0] === 0x89 &&
          slice[1] === 0x50 &&
          slice[2] === 0x4e &&
          slice[3] === 0x47 &&
          slice[4] === 0x0d &&
          slice[5] === 0x0a &&
          slice[6] === 0x1a &&
          slice[7] === 0x0a
        );

      case '.gif':
        return (
          bytesRead >= 4 &&
          slice[0] === 0x47 &&
          slice[1] === 0x49 &&
          slice[2] === 0x46 &&
          slice[3] === 0x38
        );

      case '.webp':
        return (
          bytesRead >= 12 &&
          slice.subarray(0, 4).toString('ascii') === 'RIFF' &&
          slice.subarray(8, 12).toString('ascii') === 'WEBP'
        );

      case '.pdf':
        return bytesRead >= 5 && slice.subarray(0, 5).toString('ascii') === '%PDF-';

      case '.txt':
        // Reject binary payloads masquerading as plain text
        return !slice.includes(0x00);

      default:
        return false;
    }
  } finally {
    await handle.close();
  }
}

/**
 * Deletes a file safely, ignoring ENOENT if it was already removed.
 */
export async function safeUnlink(filePath: string): Promise<void> {
  try {
    await fs.promises.unlink(filePath);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw err;
    }
  }
}
