export interface ImageUploadResult {
  url: string;
  fileId: string;
  thumbnailUrl: string;
}

export interface ImageTransformOptions {
  width?: number;
  height?: number;
  quality?: number;
  format?: string;
}

export interface IImageStorageService {
  isConfigured(): boolean;
  uploadImage(input: {
    buffer: Buffer;
    fileName: string;
    folder: string;
  }): Promise<ImageUploadResult>;
  deleteImage(fileId: string): Promise<void>;
  getOptimizedUrl(url: string, options?: ImageTransformOptions): string;
  getThumbnailUrl(url: string): string;
}

