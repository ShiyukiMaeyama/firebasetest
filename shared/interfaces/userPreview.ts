import { IImageInfo } from './imageInfo'

export interface IUserPreview {
  readonly authId: string
  readonly userId: string
  readonly username: string
  readonly imageInfo: IImageInfo | null
}
