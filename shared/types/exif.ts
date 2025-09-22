import { IImageInfo } from './imageInfo'

export type Exif = {
  cameraReference: FirestoreDocumentReference | null
  cameraImage: IImageInfo | null
  cameraModel: string | null
  lensReference: FirestoreDocumentReference | null
  lensImage: IImageInfo | null
  lensModel: string | null
  focalLength: string | null
  fNumber: string | null
  iso: string | null
  shutterSpeedValue: string | null
  exposureBias: string | null
}
