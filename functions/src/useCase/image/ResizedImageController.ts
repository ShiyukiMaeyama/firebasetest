// cf: https://tech.appbrew.io/entry/2020/01/15/120000
import * as functions from 'firebase-functions'
import sharp from 'sharp'
import { tmpdir } from 'os'
import * as path from 'path'
import { fromBuffer } from 'file-type'
import { unlinkSync } from 'fs'
import { bucket } from '../../firebaseConstant'
import { ulid } from 'ulid'
import { dayjs } from '../../utils/dayjs'

export class ResizedImageController {
  private readonly defaultUserAvatarPath = 'users/default/me.png'
  private readonly filePath: string
  private readonly requestedWidth: number | null = null
  private readonly requestedHeight: number | null = null

  get isUserImagePath(): boolean {
    return this.filePath.startsWith('users')
  }

  // ユーザ画像のキャッシュのmax-ageは1日間にし、他は1ヶ月
  get maxAge(): number {
    return this.isUserImagePath
      ? dayjs.duration({ days: 1 }).asSeconds()
      : dayjs.duration({ months: 1 }).asSeconds()
  }

  constructor(request: functions.https.Request) {
    // RequestのPathからStorage内のPathを定義（頭にある'/'を消す必要がある）
    this.filePath = request.path.substr(1)

    // Query内のサイズがある場合、リサイズしたいwidthとheightを定義
    if (typeof request.query.size !== 'string') {
      return
    }
    const [width, height] = request.query.size.split('x')
    this.requestedWidth = width ? Number(width) : null
    this.requestedHeight = height ? Number(height) : null
  }

  async onRequestResizedImage(response: functions.Response) {
    const filePath = await this.getStorageFilePath()

    // ストレージのランダムなTMPファイルに画像を一時保存
    const tempFilePath = path.join(tmpdir(), ulid())
    await bucket.file(filePath).download({ destination: tempFilePath })
    const resizedImageBuffer = await this.getResizedImageBuffer(tempFilePath)
    const contentType = await fromBuffer(resizedImageBuffer)

    // 直前に作ったTMPファイルを削除
    unlinkSync(tempFilePath)

    response.set('Cache-Control', `public, max-age=${this.maxAge}`)
    response.set('Content-Type', contentType ? contentType.mime : 'image/webp')
    response.status(200).send(resizedImageBuffer)
  }

  private async getStorageFilePath(): Promise<string> {
    if (!this.isUserImagePath) {
      return this.filePath
    }

    // ユーザーの画像の場合、存在していない可能性があります。その場合はデフォルトのプロフィール写真のPathを返す
    const isFileExisting = await bucket.file(this.filePath).exists()
    return isFileExisting[0] ? this.filePath : this.defaultUserAvatarPath
  }

  private async getResizedImageBuffer(filePath: string): Promise<Buffer> {
    let sharpImage = sharp(filePath)

    // widthまたheightが定義されてる場合、画像をresizeする
    if (this.requestedWidth || this.requestedHeight) {
      sharpImage = sharpImage.resize(this.requestedWidth, this.requestedHeight)
    }

    /**
     * EXIF内のrotationを使って、画像ファイルを正しい方向に変換する
     * 画像のフォーマットをwebpに変換する
     */
    return await sharpImage
      .rotate()
      .webp({
        lossless: true
      })
      .toBuffer()
  }
}
