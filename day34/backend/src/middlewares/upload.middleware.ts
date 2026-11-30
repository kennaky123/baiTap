import crypto from 'crypto';
import path from 'path';
import { NextFunction, Request, Response } from 'express';
import multer, { FileFilterCallback } from 'multer';
import {
  ALLOWED_FILE_TYPES,
  MAX_FILES,
  MAX_FILE_SIZE,
  UPLOAD_DIR,
} from '../config/upload.config';
import { safeUnlink, verifyMagicBytes } from '../utils/fileSecurity';

export class UploadValidationError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = 'UploadValidationError';
    this.statusCode = statusCode;
  }
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    // Use UUID filenames to avoid collisions, special chars, and path traversal
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const fileFilter = (_req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const allowedMimeTypes = ALLOWED_FILE_TYPES[ext];

  if (!allowedMimeTypes) {
    cb(
      new UploadValidationError(
        400,
        `Định dạng file "${ext || 'không xác định'}" không được hỗ trợ. Chỉ cho phép: ${Object.keys(
          ALLOWED_FILE_TYPES
        ).join(', ')}.`
      )
    );
    return;
  }

  if (!allowedMimeTypes.includes(file.mimetype)) {
    cb(
      new UploadValidationError(
        400,
        `MIME type "${file.mimetype}" không hợp lệ cho phần mở rộng "${ext}".`
      )
    );
    return;
  }

  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: MAX_FILES,
  },
});

export const uploadSingle = upload.single('file');
export const uploadMultiple = upload.array('files', MAX_FILES);

/**
 * Verifies magic bytes of all uploaded files; cleans up every file if any check fails.
 */
export async function validateUploadedFiles(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const files: Express.Multer.File[] = req.file
    ? [req.file]
    : Array.isArray(req.files)
    ? req.files
    : [];

  if (files.length === 0) {
    next();
    return;
  }

  try {
    for (const file of files) {
      const ext = path.extname(file.filename).toLowerCase();
      const isValid = await verifyMagicBytes(file.path, ext);
      if (!isValid) {
        await Promise.all(files.map((item) => safeUnlink(item.path)));
        next(
          new UploadValidationError(
            400,
            'Nội dung file không khớp với định dạng cho phép (phát hiện file giả mạo).'
          )
        );
        return;
      }
    }
    next();
  } catch (err) {
    await Promise.all(files.map((item) => safeUnlink(item.path)));
    next(err);
  }
}
