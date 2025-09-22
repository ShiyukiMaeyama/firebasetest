import { Award } from '../types/award'
import { Exif } from '../types/exif'
import { ModerationTags } from '../types/moderationTags'
import { PhotoPostedFrom } from '../types/PhotoPostedFrom'
import { IImageInfo } from './imageInfo'
import { IContestPreview } from './contestPreview'

export interface IPhoto {
  readonly createdAt: FirestoreTimestamp
  readonly updatedAt: FirestoreTimestamp
  readonly posterDeletedAt?: FirestoreTimestamp
  readonly authId: string
  readonly userId: string
  readonly username: string
  readonly photoImageInfo: IImageInfo
  readonly userImageInfo: IImageInfo | null
  readonly award: Award | null
  readonly photoTitle: string
  readonly photoDetail: string
  readonly voteCount: number
  readonly likeCount: number
  readonly contest: IContestPreview
  readonly exif: Exif | null
  readonly followersAuthIds?: string[]
  readonly tags?: string[]
  readonly tagScores?: number[]
  readonly moderationTags?: ModerationTags | null
  readonly placeName?: string | null
  readonly postedFrom?: PhotoPostedFrom
}
