import { CampaignStatus } from '../types/campaignStatus'
import { IImageInfo } from './imageInfo'

export interface ICampaign {
  readonly createdAt: FirestoreTimestamp
  readonly updatedAt: FirestoreTimestamp
  readonly campaignTitle: string
  readonly campaignDetails: string
  readonly bannerImageInfo: IImageInfo
  readonly isVisibleOnTopBanner: boolean
  readonly campaignId: string
  readonly campaignUrl: string
  readonly campaignStatus: CampaignStatus
  readonly rewardTicketCount: number
  readonly startAt: FirestoreTimestamp
  readonly endAt: FirestoreTimestamp
  readonly campaignUsersCount?: number
}
