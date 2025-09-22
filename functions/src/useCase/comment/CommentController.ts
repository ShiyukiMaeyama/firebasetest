import { PhotoRepository } from '../photo/PhotoRepository'
import { NotificationRepository } from '../notification/NotificationRepository'
import { CommentRepository } from './CommentRepository'
import { UserRepository } from '../user/UserRepository'
import { IComment } from '../../shared-camecon/interfaces/comment'
import IMessagingService from '../notification/MessagingService'
import { IPhoto } from '../../shared-camecon/interfaces/photo'

export default class CommentController {
  private readonly reference: FirebaseFirestore.DocumentReference
  private readonly firestore: FirebaseFirestore.Firestore
  private readonly messagingService?: IMessagingService

  constructor(
    reference: FirebaseFirestore.DocumentReference,
    messagingService?: IMessagingService
  ) {
    this.reference = reference
    this.firestore = reference.firestore
    this.messagingService = messagingService
  }

  /**
   * Commentが作成された時に通知を作成する
   */
  async onCreate(commentData: IComment) {
    const photo = await new PhotoRepository().getPhotoFromReference(
      commentData.photoReference
    )
    if (!photo) {
      throw new Error('No photo found for this comment')
    }

    const notificationRepository = new NotificationRepository(this.firestore)
    const commentRepository = new CommentRepository(this.firestore)
    const photoComments = await commentRepository.getPhotoComments(
      commentData.photoReference
    )
    const authIdToNotify = photoComments
      .map((photoComment) => photoComment.userReference.id)
      .reduce((authIds: string[], currentAuthId: string) => {
        // 写真の投稿者に追加で通知を送らない
        if (currentAuthId === photo.authId) {
          return authIds
        }
        // コメントをした人に通知を送らない
        if (currentAuthId === commentData.userReference.id) {
          return authIds
        }
        // 2回同じ人に通知を送らない
        if (authIds.find((authId) => authId === currentAuthId)) {
          return authIds
        }
        return [...authIds, currentAuthId]
      }, [])

    const batch = this.firestore.batch()
    // 写真投稿者への通知 (コメント投稿者ではない場合のみ)
    if (photo.authId !== commentData.userReference.id) {
      notificationRepository.createCommentNotificationInBatch(
        batch,
        photo.authId,
        photo,
        commentData,
        'comment'
      )
    }
    // その他のコメントの投稿者への通知
    authIdToNotify.forEach((authId) => {
      notificationRepository.createCommentNotificationInBatch(
        batch,
        authId,
        photo,
        commentData,
        'afterOwnComment'
      )
    })
    await batch.commit()
    await this.sendPushNotification(commentData, photo, authIdToNotify)
  }

  // Commentのlikersが変更された場合「コメントがいいねされた」通知を送る
  async onUpdate(beforeComment: IComment, afterComment: IComment) {
    // いいね！がなかった場合、通知がいらないので早期return
    if (beforeComment.likers.length === afterComment.likers.length) {
      return
    }

    const photoRepository = new PhotoRepository()
    const userRepository = new UserRepository(this.firestore)
    const lastLikerAuthId = afterComment.likers[afterComment.likers.length - 1]
    const [photo, likerUser] = await Promise.all([
      photoRepository.getPhotoFromReference(afterComment.photoReference),
      userRepository.getUserByAuthId(lastLikerAuthId)
    ])

    if (!photo) {
      throw new Error('No photo found')
    }
    if (!likerUser) {
      throw new Error('No user found')
    }

    await new NotificationRepository(
      this.firestore
    ).createCommentLikedNotification({
      comment: afterComment,
      photo,
      fromUser: {
        username: likerUser.username,
        userId: likerUser.userId,
        reference: userRepository.getUserDocumentReferenceById(likerUser.authId)
      }
    })
  }

  private async sendPushNotification(
    commentData: IComment,
    photo: IPhoto,
    authIdToNotify: string[]
  ) {
    await this.messagingService?.sendCommentReceivedMessage({
      photoReference: commentData.photoReference,
      photo: photo,
      targetAuthId: photo.authId,
      fromUsername: commentData.username,
      notificationType: 'comment'
    })
    for (const authId of authIdToNotify) {
      await this.messagingService?.sendCommentReceivedMessage({
        photoReference: commentData.photoReference,
        photo: photo,
        targetAuthId: authId,
        fromUsername: commentData.username,
        notificationType: 'afterOwnComment'
      })
    }
  }
}
