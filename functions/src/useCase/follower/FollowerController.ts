import { NotificationRepository } from '../notification/NotificationRepository'
import { UserRepository } from '../user/UserRepository'
import admin from 'firebase-admin'
import { IFollower } from '../../shared-camecon/interfaces/follower'
import IMessagingService from '../notification/MessagingService'
import FollowersRepository from '../../repository/followersRepository'

export default class FollowerController {
  private readonly reference: FirebaseFirestore.DocumentReference
  private readonly followedUserReference: FirebaseFirestore.DocumentReference
  private readonly firestore: FirebaseFirestore.Firestore
  private readonly messagingService?: IMessagingService
  private readonly followersRepository: FollowersRepository

  constructor({
    reference,
    followersRepository,
    messagingService
  }: {
    reference: FirebaseFirestore.DocumentReference
    followersRepository: FollowersRepository
    messagingService?: IMessagingService
  }) {
    this.reference = reference
    const followedUserReference = reference.parent.parent
    if (!followedUserReference) {
      throw new Error('followed user not found')
    }
    this.followedUserReference = followedUserReference
    this.firestore = reference.firestore
    this.messagingService = messagingService
    this.followersRepository = followersRepository
  }

  // Followerが作成された時に対象ユーザーのFollowerCountとFollowingCountを更新する
  async onCreate(followerData: IFollower) {
    const userRepository = new UserRepository(this.firestore)
    const notificationRepository = new NotificationRepository(this.firestore)
    const followerUser = await userRepository.getUserByAuthId(
      followerData.userReference.id
    )

    if (!followerUser) {
      throw new Error('follower user not found')
    }

    const batch = this.firestore.batch()

    // フォローされたユーザーの followerCount を increment
    batch.set(
      this.followedUserReference,
      { followerCount: admin.firestore.FieldValue.increment(1) },
      { merge: true }
    )

    // フォローしたユーザーの followingCount を increment
    batch.set(
      followerData.userReference,
      { followingCount: admin.firestore.FieldValue.increment(1) },
      { merge: true }
    )

    // フォローされたユーザーに通知を送る
    const followedUserReference = userRepository.getUserDocumentReferenceById(
      followerUser.authId
    )
    notificationRepository.createFollowedNotificationInBatch({
      batch,
      authId: this.followedUserReference.id,
      fromUser: {
        userId: followerUser.userId,
        username: followerUser.username,
        reference: followedUserReference
      }
    })
    await batch.commit()

    // フォローされたユーザーにプッシュ通知を送信
    await this.messagingService?.sendFollowedMessage({
      followedUserAuthId: this.followedUserReference.id,
      fromUser: followerUser
    })

    // フォローしたユーザーのTimelineにフォローされたユーザーの写真が表示されるようにする
    await this.followersRepository.addFollowerAuthIdToLastPhotos({
      followerAuthId: followerUser.authId,
      followedAuthId: this.followedUserReference.id
    })
  }

  // Followerが削除された時に対象ユーザーのFollowerCountとFollowingCountを更新する
  async onDelete(followerData: IFollower) {
    // フォローされたユーザーの document reference を取得
    const unfollowedUserReference = this.followedUserReference
    const batch = this.firestore.batch()

    // フォローされたユーザーの followerCount を decrement
    batch.set(
      unfollowedUserReference,
      { followerCount: admin.firestore.FieldValue.increment(-1) },
      { merge: true }
    )

    // フォローしたユーザーの followingCount を decrement
    batch.set(
      followerData.userReference,
      { followingCount: admin.firestore.FieldValue.increment(-1) },
      { merge: true }
    )

    await batch.commit()

    await this.followersRepository.deletePhotoFollowerAuthId(
      followerData.userReference.id
    )
  }
}
