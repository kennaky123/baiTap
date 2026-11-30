import fs from 'node:fs/promises';
import path from 'node:path';

const deleteFolder = async (folderPath) => {
  try {
    const entries = await fs.readdir(folderPath, { withFileTypes: true });
    await Promise.all(
      entries.map(async (entry) => {
        const fullPath = path.join(folderPath, entry.name);
        if (entry.isDirectory()) {
          await deleteFolder(fullPath);
        } else {
          await fs.unlink(fullPath);
        }
      })
    );
    await fs.rmdir(folderPath);
    console.log(`Đã xóa thư mục: ${folderPath}`);
  } catch (err) {
    if (err.code === 'ENOENT') return;
    console.error(`Lỗi khi xóa thư mục ${folderPath}:`, err);
  }
};

await deleteFolder(path.join(import.meta.dirname, 'data'));