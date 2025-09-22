import { DownloadableFile } from '../useCase/interfaces/DownloadableFile'
import { Bucket } from '@google-cloud/storage'

export class DownloadableStorageFile implements DownloadableFile {
  constructor(private bucket: Bucket, private _path: string) {}

  get path(): string {
    return this._path
  }

  get downloadUrl(): string {
    const encodedPath = encodeURIComponent(this._path)
    return `https://firebasestorage.googleapis.com/v0/b/${this.bucket.name}/o/${encodedPath}?alt=media`
  }
}
