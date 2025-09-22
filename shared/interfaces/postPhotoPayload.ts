import { Exif } from '../types/exif'
import { PhotoPostedFrom } from '../types/PhotoPostedFrom'
import { IBusinessContest, IContest, IUserContest } from './contest'
import { IUser } from './user'

export interface PostPhotoPayload {
  user: IUser
  contest: IContest | IUserContest | IBusinessContest
  photoPath: string
  photoSize: { width: number; height: number }
  photoTitle: string
  photoDetail: string
  exif: Exif | null
  placeName: string | null
  postedFrom: PhotoPostedFrom
}
