import { ContestPublisher } from '../interfaces/contestPublisher'
import { ContestPublishStatus } from '../types/contestPublishStatus'
import { ContestType } from '../types/contestType'
import { IImageInfo } from '../interfaces/imageInfo'

export interface IContestPreview {
  readonly createdAt: FirestoreTimestamp
  readonly contestId: string
  readonly contestTitle: string
  readonly startDate: FirestoreTimestamp
  readonly endDate: FirestoreTimestamp
  readonly contestImageInfo: IImageInfo
  readonly contestType: ContestType
  readonly contestPublisher: ContestPublisher | null
  readonly contestPublishStatus: ContestPublishStatus | null
  readonly isPrivate: boolean
}
