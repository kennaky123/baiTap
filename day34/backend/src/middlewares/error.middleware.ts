import { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { MAX_FILES, MAX_FILE_SIZE_MB } from '../config/upload.config';
import { UploadValidationError } from './upload.middleware';

export function errorMiddleware(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof multer.MulterError) {
    switch (err.code) {
      case 'LIMIT_FILE_SIZE':
        res.status(413).json({
          message: `Dung lượng file vượt quá giới hạn ${MAX_FILE_SIZE_MB}MB.`,
        });
        return;
      case 'LIMIT_FILE_COUNT':
        res.status(400).json({
          message: `Số lượng file vượt quá giới hạn tối đa ${MAX_FILES} file/lần.`,
        });
        return;
      case 'LIMIT_UNEXPECTED_FILE':
        res.status(400).json({
          message: 'Tên trường upload không hợp lệ hoặc vượt quá số lượng cho phép.',
        });
        return;
      default:
        res.status(400).json({
          message: `Lỗi upload file: ${err.message}`,
        });
        return;
    }
  }

  if (err instanceof UploadValidationError) {
    res.status(err.statusCode).json({
      message: err.message,
    });
    return;
  }

  if (err.message === 'CORS_NOT_ALLOWED') {
    res.status(403).json({
      message: 'Origin không được phép truy cập bởi chính sách CORS.',
    });
    return;
  }

  console.error('Unhandled error:', err);
  res.status(500).json({
    message: 'Đã xảy ra lỗi hệ thống trên máy chủ.',
  });
}
