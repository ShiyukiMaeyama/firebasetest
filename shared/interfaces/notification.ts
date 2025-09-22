import { Award } from '../types/award'
import { IImageInfo } from '../interfaces/imageInfo'
import { NotificationType } from '../types/notificationType'
import { ICampaign } from './campaign'
import { IBusinessContest, IUserContest } from './contest'
import { IMessage } from './message'

export type FromUser = {
  username: string
  userId: string
  reference: FirestoreDocumentReference
}

export type AwardPhoto = {
  photoTitle: string
  photoImageInfo: IImageInfo
  photoReference: FirestoreDocumentReference
  photoAward: Award
}

export type VerifiedContest = {
  contestImageInfo: IImageInfo
  contestTitle: string
  contestReference: FirestoreDocumentReference
}

export type InformationPreview = {
  id: string
  title: string
}

export interface INotification {
  readonly createdAt: FirestoreTimestamp
  readonly updatedAt: FirestoreTimestamp
  readonly notificationType: NotificationType
  readonly photoReference?: FirestoreDocumentReference
  readonly photoImageInfo?: IImageInfo
  readonly fromUser?: FromUser
  readonly awardPhoto?: AwardPhoto
  readonly verifiedContest?: VerifiedContest
  readonly loginBonusVoteCount?: number
  readonly information?: InformationPreview
  readonly campaign?: ICampaign
  readonly newContest?: IBusinessContest
  readonly finishedContest?: IUserContest
  readonly conversationMessage?: IMessage
}
