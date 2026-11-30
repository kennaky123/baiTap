import {
  FileListResponse,
  MultipleUploadResponse,
  SingleUploadResponse,
} from '../types/file';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

async function parseJsonOrThrow<T>(response: Response): Promise<T> {
  const data = (await response.json().catch(() => ({}))) as { message?: string };
  if (!response.ok) {
    throw new Error(data.message || `Yêu cầu thất bại (HTTP ${response.status}).`);
  }
  return data as T;
}

export async function fetchFiles(): Promise<FileListResponse> {
  const response = await fetch(`${API_BASE_URL}/api/files`);
  return parseJsonOrThrow<FileListResponse>(response);
}

export async function uploadFiles(files: File[]): Promise<SingleUploadResponse | MultipleUploadResponse> {
  const formData = new FormData();

  if (files.length === 1) {
    formData.append('file', files[0]);
    const response = await fetch(`${API_BASE_URL}/api/upload/single`, {
      method: 'POST',
      body: formData,
    });
    return parseJsonOrThrow<SingleUploadResponse>(response);
  }

  for (const file of files) {
    formData.append('files', file);
  }
  const response = await fetch(`${API_BASE_URL}/api/upload/multiple`, {
    method: 'POST',
    body: formData,
  });
  return parseJsonOrThrow<MultipleUploadResponse>(response);
}

export async function deleteFile(filename: string): Promise<{ message: string; filename: string }> {
  const response = await fetch(
    `${API_BASE_URL}/api/files/${encodeURIComponent(filename)}`,
    {
      method: 'DELETE',
    }
  );
  return parseJsonOrThrow<{ message: string; filename: string }>(response);
}
