import { UserPersonalInfo } from '../types/userPersonalInfo'
import { OnboardingProgress } from '../types/onboardingProgress'
import { VisitedPageKey } from '../types/visitedPages'
import { IImageInfo } from './imageInfo'

export interface IBaseUser {
  readonly createdAt: FirestoreTimestamp
  readonly updatedAt: FirestoreTimestamp
  readonly authId: string
  readonly userId: string
  readonly profile: string
  readonly userImageInfo?: IImageInfo | null
  readonly username: string
  readonly twitterId: string
  readonly facebookId: string
  readonly instagramId: string
  readonly followerCount?: number
  readonly unreadMessageIds?: string[]
}

export interface IUser extends IBaseUser {
  readonly lastLoginAt: FirestoreTimestamp
  readonly deletedAt?: FirestoreTimestamp
  readonly lastInactiveNotifiedAt?: FirestoreTimestamp
  readonly bannedAt?: FirestoreTimestamp
  readonly consecutiveLoginDays?: number
  readonly lineToken: string
  readonly followingCount?: number
  readonly voteCount: number
  readonly rank?: number | null
  readonly blockedUsers?: string[]
  readonly totalAwardCount?: number
  readonly bronzeAwardCount?: number
  readonly silverAwardCount?: number
  readonly goldAwardCount?: number
  readonly officialContestVotedPhotoCount?: number
  readonly userContestVotedPhotoCount?: number
  readonly businessContestVotedPhotoCount?: number
  readonly totalVotedPhotoCount?: number
  readonly officialContestLikedPhotoCount?: number
  readonly userContestLikedPhotoCount?: number
  readonly businessContestLikedPhotoCount?: number
  readonly totalLikedPhotoCount?: number
  readonly officialContestPostedPhotoCount?: number
  readonly userContestPostedPhotoCount?: number
  readonly businessContestPostedPhotoCount?: number
  readonly totalPostedPhotoCount?: number
  readonly selfInviteCode?: string
  readonly referredInviteCode?: string | null
  readonly onboardingProgress?: OnboardingProgress
  readonly visitedPages?: VisitedPageKey[]
  readonly userPersonalInfo?: UserPersonalInfo
  readonly isBanned?: boolean
}

export interface IBusinessUser extends IBaseUser {
  readonly website: string
  readonly ticketCount: number
}

export interface IArchivedUser extends IUser {
  readonly reason: string
  readonly reasonDetail: string
  readonly refreshToken: string
  readonly appleRefreshToken: string | null
}
