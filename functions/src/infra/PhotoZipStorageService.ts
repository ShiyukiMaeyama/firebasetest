import { Bucket } from '@google-cloud/storage'
import JSZip from 'jszip'
import { dayjs } from '../utils/dayjs'
import path from 'path'
import { tmpdir } from 'os'
import fs, { unlinkSync } from 'fs'
import { PhotoZipService } from '../useCase/interfaces/PhotoZipService'
import { DownloadableStorageFile } from './DownloadableStorageFile'

export class PhotoZipStorageService implements PhotoZipService {
  constructor(private readonly bucket: Bucket) {}

  async createZipFile(photoPaths: string[]): Promise<DownloadableStorageFile> {
    const jsZip = new JSZip()

    await Promise.all(
      photoPaths.map(async (photoPath) => {
        const file = await this.bucket.file(photoPath)
        const content = await file.download()
        jsZip.file(file.name, content[0])
      })
    )

    const zipBuffer = await jsZip.generateAsync({ type: 'nodebuffer' })
    const destinationPrefix = photoPaths[0].replace(/(.+)\/.+$/, '$1')

    const zipFilePath = await this.uploadZipFile(zipBuffer, destinationPrefix)

    return new DownloadableStorageFile(this.bucket, zipFilePath)
  }

  private async uploadZipFile(
    buffer: Buffer,
    destinationPrefix: string
  ): Promise<string> {
    const timestamp = dayjs().format(`YYYYMMDDHHmmss`)
    const fileName = `camecon-download-${timestamp}.zip`

    const tempFilePath = path.join(tmpdir(), fileName)
    await fs.promises.writeFile(tempFilePath, buffer)

    const zipFilePath = `${destinationPrefix}/${fileName}`
    await this.bucket.upload(tempFilePath, { destination: zipFilePath })
    unlinkSync(tempFilePath)

    return zipFilePath
  }
}
