import * as functions from 'firebase-functions'
export enum ImageSize {
  Tiny = '80x80',
  Small = '256x256',
  Medium = '800x800',
  Large = '1024x1024'
}

export class ImageBuilder {
  private imageBaseUrl: string

  constructor(path: string) {
    this.imageBaseUrl = `https://${functions.config().root.imageDomain}/${path}`
  }

  getMediumThumbnailUrl() {
    const [width, _] = ImageSize.Medium.split('x')
    return `${this.imageBaseUrl}?size=${width}`
  }

  getLargeThumbnailUrl(updatedAt: Date) {
    const [width, _] = ImageSize.Large.split('x')
    return `${this.imageBaseUrl}?size=${width}&${updatedAt.getTime()}`
  }

  getFullSizeUrl() {
    return this.imageBaseUrl
  }
}
