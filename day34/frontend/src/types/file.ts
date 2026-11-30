export interface UploadedFile {
  filename: string;
  originalName?: string;
  mimetype?: string;
  size: number;
  url: string;
  isImage: boolean;
}

export interface SingleUploadResponse {
  message: string;
  file: UploadedFile;
}

export interface MultipleUploadResponse {
  message: string;
  files: UploadedFile[];
}

export interface FileListResponse {
  files: UploadedFile[];
}
