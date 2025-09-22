export interface DownloadableFile {
  get path(): string
  get downloadUrl(): string
}
