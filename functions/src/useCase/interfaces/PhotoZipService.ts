import { DownloadableFile } from './DownloadableFile'

export interface PhotoZipService {
  createZipFile(photoPaths: string[]): Promise<DownloadableFile>
}
