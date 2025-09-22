import { IImageInfo } from './imageInfo'

export interface IConversation {
  readonly createdAt: FirestoreTimestamp
  readonly updatedAt: FirestoreTimestamp
  readonly lastMessage: string
  readonly fromUserUnreadMessageIds: string[]
  readonly fromUserAuthId: string
  readonly fromUserId: string
  readonly fromUsername: string
  readonly fromUserImageInfo: IImageInfo | null
  readonly toUserAuthId: string
  readonly toUsername: string
  readonly toUserId: string
  readonly toUserImageInfo: IImageInfo | null
  readonly toUserUnreadMessageIds: string[]
  readonly joinContestPaths: string[]
}
