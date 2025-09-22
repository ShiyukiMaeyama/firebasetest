import * as admin from 'firebase-admin'
import { PhotoRepository } from '../photo/PhotoRepository'
import { NotificationRepository } from '../notification/NotificationRepository'
import { UserRepository } from '../user/UserRepository'
import { ILike } from '../../shared-camecon/interfaces/like'
import IMessagingService, {
  MessagingService
} from '../notification/MessagingService'
import LikedPhotoRepository from '../../repository/likedPhotoRepository'

export default class LikeController {
  private readonly messagingService: IMessagingService
  private readonly firestore: FirebaseFirestore.Firestore
  private readonly reference: FirebaseFirestore.DocumentReference
  private readonly likeData: ILike

  constructor({
    snapshot,
    messagingService = new MessagingService()
  }: {
    snapshot: FirestoreDocumentSnapshot
    messagingService?: IMessagingService
  }) {
    this.messagingService = messagingService
    this.likeData = snapshot.data() as ILike
    this.reference = snapshot.ref
    this.firestore = snapshot.ref.firestore
  }

  /**
   * photoのlikeCountをインクリメントする
   * notificationを作成
   * プッシュ通知を送信
   */
  async onCreate() {
    const photoRepository = new PhotoRepository()
    const userRepository = new UserRepository(this.firestore)
    const notificationRepository = new NotificationRepository(this.firestore)
    const likedPhotoRepository = new LikedPhotoRepository(this.firestore)
    const photoReference = this.reference.parent.parent!
    const contestReference = photoReference!.parent.parent!
    const photo = await photoRepository.getPhotoFromReference(photoReference)

    if (!photo) {
      throw new Error('No photo for this like')
    }

    const batch = this.firestore.batch()

    // 写真の likeCount をインクリメント
    batch.update(photoReference, {
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      likeCount: admin.firestore.FieldValue.increment(1)
    })

    // コンテストの totalLikesCount をインクリメント
    batch.update(contestReference, {
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      totalLikesCount: admin.firestore.FieldValue.increment(1)
    })

    // 「いいね！」された回数などを保存
    userRepository.updateUserLikeStatistics(batch, photo)

    // 「いいね！」した写真 subcollection に追加
    likedPhotoRepository.addLikedPhotoInBatch({
      batch,
      photoId: photoReference.id,
      photo,
      likeData: this.likeData
    })

    // 自分の写真にいいねをした場合は通知を作成しない
    if (photo.authId === this.likeData.authId) {
      await batch.commit()
      return
    }

    batch.set(
      notificationRepository
        .getNotificationCollectionReference(photo.authId)
        .doc(),
      notificationRepository.getNotificationDataForCreate({
        notificationType: 'like',
        photoReference: photoReference,
        photoImageInfo: photo.photoImageInfo,
        fromUser: {
          username: this.likeData.username || '',
          userId: this.likeData.userId,
          reference: userRepository.getUserDocumentReferenceById(
            this.likeData.authId
          )
        }
      })
    )

    await batch.commit()

    // プッシュ通知を送信
    await this.messagingService.sendReactionReceivedMessage({
      photoReference: photoReference,
      photo: photo,
      fromUsername: this.likeData.username,
      reactionType: 'like'
    })
  }
}
