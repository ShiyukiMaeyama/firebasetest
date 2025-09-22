import { ContestPublishStatus } from '../types/contestPublishStatus'
import { ContestStatus } from '../types/contestStatus'
import { PopularTag } from '../types/popularTag'
import { ContestPublisher } from './contestPublisher'
import { IImageInfo } from './imageInfo'

export interface IBaseContest {
  readonly createdAt: FirestoreTimestamp
  readonly updatedAt: FirestoreTimestamp
  readonly contestId: string
  readonly contestTitle: string
  readonly contestDetail: string
  readonly startDate: FirestoreTimestamp
  readonly endDate: FirestoreTimestamp
  readonly contestImageInfo: IImageInfo
}

export interface IContest extends IBaseContest {
  readonly entryRule: string
  readonly cameraRule: string
  readonly contestRule: string
  readonly examination: string
  readonly awardDescription: string
  readonly postedPhotosCount?: number
  readonly totalVotesCount?: number
  readonly totalLikesCount?: number
  readonly popularTags?: PopularTag[]
}

export interface IPendingContest extends IBaseContest {
  readonly publisher: ContestPublisher
  readonly publishStatus: ContestPublishStatus
  readonly rejectionReason: string | null
}

export interface IBusinessContest extends IContest {
  readonly contestStatus: ContestStatus
  readonly publisher: ContestPublisher
  readonly isPrivate: boolean
}

export interface IUserContest extends IContest {
  readonly publisher: ContestPublisher
}

export function instanceOfBusinessContest(
  object: any
): object is IBusinessContest {
  return 'contestStatus' in object
}

export function instanceOfPendingContest(
  object: any
): object is IPendingContest {
  return 'rejectionReason' in object
}

export function instanceOfUserContest(object: any): object is IUserContest {
  return 'publisher' in object
}
