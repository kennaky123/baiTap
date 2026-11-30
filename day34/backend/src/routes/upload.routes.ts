import fs from 'fs';
import path from 'path';
import { NextFunction, Request, Response, Router } from 'express';
import { IMAGE_EXTENSIONS, UPLOAD_DIR } from '../config/upload.config';
import {
  uploadMultiple,
  uploadSingle,
  validateUploadedFiles,
} from '../middlewares/upload.middleware';
import { resolveSafeUploadPath } from '../utils/fileSecurity';

const router = Router();

function buildFileUrl(req: Request, filename: string): string {
  return `${req.protocol}://${req.get('host')}/uploads/${encodeURIComponent(filename)}`;
}

function mapMulterFile(req: Request, file: Express.Multer.File) {
  const ext = path.extname(file.filename).toLowerCase();
  return {
    filename: file.filename,
    originalName: file.originalname,
    mimetype: file.mimetype,
    size: file.size,
    url: buildFileUrl(req, file.filename),
    isImage: IMAGE_EXTENSIONS.has(ext),
  };
}

router.post(
  '/upload/single',
  uploadSingle,
  validateUploadedFiles,
  (req: Request, res: Response) => {
    if (!req.file) {
      res.status(400).json({ message: 'Vui lòng chọn một file để tải lên.' });
      return;
    }

    res.status(201).json({
      message: 'Tải lên file thành công.',
      file: mapMulterFile(req, req.file),
    });
  }
);

router.post(
  '/upload/multiple',
  uploadMultiple,
  validateUploadedFiles,
  (req: Request, res: Response) => {
    const files = Array.isArray(req.files) ? req.files : [];
    if (files.length === 0) {
      res.status(400).json({ message: 'Vui lòng chọn ít nhất một file để tải lên.' });
      return;
    }

    res.status(201).json({
      message: `Đã tải lên ${files.length} file thành công.`,
      files: files.map((file) => mapMulterFile(req, file)),
    });
  }
);

router.get('/files', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const entries = await fs.promises.readdir(UPLOAD_DIR, { withFileTypes: true });
    const visibleFiles = entries.filter(
      (entry) => entry.isFile() && !entry.name.startsWith('.')
    );

    const fileInfos = await Promise.all(
      visibleFiles.map(async (entry) => {
        const filePath = path.join(UPLOAD_DIR, entry.name);
        const stat = await fs.promises.stat(filePath);
        const ext = path.extname(entry.name).toLowerCase();
        return {
          filename: entry.name,
          size: stat.size,
          url: buildFileUrl(req, entry.name),
          isImage: IMAGE_EXTENSIONS.has(ext),
          createdAt: stat.birthtimeMs || stat.mtimeMs,
        };
      })
    );

    fileInfos.sort((a, b) => b.createdAt - a.createdAt);

    res.status(200).json({
      files: fileInfos.map(({ createdAt: _createdAt, ...rest }) => rest),
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/files/:filename', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filename = String(req.params.filename || '');
    const safePath = resolveSafeUploadPath(filename);

    if (!safePath) {
      res.status(400).json({ message: 'Tên file không hợp lệ.' });
      return;
    }

    try {
      await fs.promises.access(safePath, fs.constants.F_OK);
    } catch {
      res.status(404).json({ message: 'Không tìm thấy file cần xóa.' });
      return;
    }

    await fs.promises.unlink(safePath);
    res.status(200).json({
      message: 'Đã xóa file thành công.',
      filename,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
