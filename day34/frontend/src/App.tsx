import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { deleteFile, fetchFiles, uploadFiles } from './services/uploadApi';
import { UploadedFile } from './types/file';

interface SelectedFileItem {
  id: string;
  file: File;
  previewUrl: string | null;
}

const MAX_FILES = 5;
const MAX_FILE_SIZE_MB = 5;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function App() {
  const [selectedFiles, setSelectedFiles] = useState<SelectedFileItem[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const selectedRef = useRef<SelectedFileItem[]>([]);

  selectedRef.current = selectedFiles;

  useEffect(() => {
    void loadUploadedFiles();
    return () => {
      for (const item of selectedRef.current) {
        if (item.previewUrl) {
          URL.revokeObjectURL(item.previewUrl);
        }
      }
    };
  }, []);

  async function loadUploadedFiles() {
    setIsLoadingList(true);
    try {
      const data = await fetchFiles();
      setUploadedFiles(data.files);
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : 'Không thể tải danh sách file.'
      );
    } finally {
      setIsLoadingList(false);
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const incoming = Array.from(fileList);
    const availableSlots = MAX_FILES - selectedFiles.length;

    if (availableSlots <= 0) {
      setStatusMessage(`Chỉ được chọn tối đa ${MAX_FILES} file mỗi lần tải lên.`);
      e.target.value = '';
      return;
    }

    const accepted = incoming.slice(0, availableSlots);
    const newItems: SelectedFileItem[] = accepted.map((file) => ({
      id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2)}`,
      file,
      previewUrl: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
    }));

    setSelectedFiles((prev) => [...prev, ...newItems]);

    if (incoming.length > availableSlots) {
      setStatusMessage(
        `Đã giữ lại ${availableSlots} file đầu tiên (tối đa ${MAX_FILES} file/lần).`
      );
    } else {
      setStatusMessage(null);
    }

    e.target.value = '';
  }

  function removeSelectedFile(id: string) {
    setSelectedFiles((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  }

  function clearSelectedFiles() {
    for (const item of selectedFiles) {
      if (item.previewUrl) {
        URL.revokeObjectURL(item.previewUrl);
      }
    }
    setSelectedFiles([]);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (selectedFiles.length === 0) return;

    setIsUploading(true);
    setStatusMessage(null);
    try {
      const result = await uploadFiles(selectedFiles.map((item) => item.file));
      clearSelectedFiles();
      setStatusMessage(result.message);
      await loadUploadedFiles();
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Tải lên thất bại.');
    } finally {
      setIsUploading(false);
    }
  }

  async function handleDelete(filename: string) {
    setStatusMessage(null);
    try {
      const result = await deleteFile(filename);
      setUploadedFiles((prev) => prev.filter((file) => file.filename !== filename));
      setStatusMessage(result.message);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Xóa file thất bại.');
    }
  }

  return (
    <main>
      <h1>Upload File</h1>
      <p>
        Hỗ trợ JPG, PNG, GIF, WEBP, PDF, TXT — tối đa {MAX_FILE_SIZE_MB}MB/file và{' '}
        {MAX_FILES} file/lần.
      </p>

      <section>
        <form onSubmit={handleSubmit}>
          <div>
            <label htmlFor="file-input">Chọn file: </label>
            <input
              id="file-input"
              type="file"
              multiple
              accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,.txt"
              onChange={handleFileChange}
              disabled={isUploading}
            />
          </div>

          {selectedFiles.length > 0 && (
            <div>
              <p>
                Đã chọn ({selectedFiles.length}/{MAX_FILES}):
              </p>
              <ul>
                {selectedFiles.map((item) => (
                  <li key={item.id}>
                    {item.previewUrl && (
                      <div>
                        <img src={item.previewUrl} alt={item.file.name} width={80} />
                      </div>
                    )}
                    <span>
                      {item.file.name} ({formatFileSize(item.file.size)}){' '}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeSelectedFile(item.id)}
                      disabled={isUploading}
                    >
                      Bỏ
                    </button>
                  </li>
                ))}
              </ul>

              <div>
                <button
                  type="button"
                  onClick={clearSelectedFiles}
                  disabled={isUploading}
                >
                  Xóa chọn
                </button>{' '}
                <button type="submit" disabled={isUploading}>
                  {isUploading ? 'Đang tải lên...' : `Tải lên (${selectedFiles.length})`}
                </button>
              </div>
            </div>
          )}
        </form>

        {statusMessage && <p role="status">{statusMessage}</p>}
      </section>

      <hr />

      <section>
        <h2>File đã tải lên ({uploadedFiles.length})</h2>
        <button
          type="button"
          onClick={() => void loadUploadedFiles()}
          disabled={isLoadingList}
        >
          Làm mới
        </button>

        {isLoadingList ? (
          <p>Đang tải danh sách...</p>
        ) : uploadedFiles.length === 0 ? (
          <p>Chưa có file nào được tải lên.</p>
        ) : (
          <ul>
            {uploadedFiles.map((file) => (
              <li key={file.filename}>
                {file.isImage && (
                  <div>
                    <img src={file.url} alt={file.filename} width={80} />
                  </div>
                )}
                <span>
                  {file.filename} ({formatFileSize(file.size)}){' '}
                </span>
                <a href={file.url} target="_blank" rel="noreferrer">
                  Xem
                </a>{' '}
                <button type="button" onClick={() => void handleDelete(file.filename)}>
                  Xóa
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

export default App;
