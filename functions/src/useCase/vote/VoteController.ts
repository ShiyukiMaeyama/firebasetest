import { PhotoRepository } from '../photo/PhotoRepository'
import { UserRepository } from '../user/UserRepository'
import { VoteRepository } from './VoteRepository'
import { NotificationRepository } from '../notification/NotificationRepository'
import { IVote } from '../../shared-camecon/interfaces/vote'
import VotedPhotosRepository from '../../repository/votedPhotosRepository'
import IMessagingService from '../notification/MessagingService'
import * as admin from 'firebase-admin'

export default class VoteController {
  private readonly firestore: FirebaseFirestore.Firestore
  private readonly snapshot: FirebaseFirestore.DocumentSnapshot
  private readonly messagingService?: IMessagingService

  constructor(
    firestore: FirebaseFirestore.Firestore,
    snapshot: FirebaseFirestore.DocumentSnapshot,
    messagingService?: IMessagingService
  ) {
    this.firestore = firestore
    this.snapshot = snapshot
    this.messagingService = messagingService
  }

  /**
   * voteが作成された時に：
   * photoのvoteCountをインクリメント
   * contestのtotalVotesCountをインクリメント
   * userのvoteCountをディクリメント
   * userのvotedPhoto サブコレクションに photoのコピーを入れる
   * notificationを作成
   */
  async onCreate() {
    const voteRepository = new VoteRepository(this.firestore)
    const photoRepository = new PhotoRepository()
    const userRepository = new UserRepository(this.firestore)
    const voteEntity = this.snapshot.data() as IVote
    const photoReference = voteRepository.getPhotoDocumentReference(
      this.snapshot.ref
    )
    const contestReference = photoRepository.getContestReference(photoReference)
    const photo = await photoRepository.getPhotoFromReference(photoReference)

    if (!photo) {
      throw new Error('No photo for this vote')
    }

    const notificationRepository = new NotificationRepository(this.firestore)
    const votedPhotosRepository = new VotedPhotosRepository(this.firestore)

    const batch = this.firestore.batch()

    photoRepository.incrementVoteCountInBatch(batch, photoReference)
    userRepository.decrementVoteCountInBatch(
      batch,
      userRepository.getUserDocumentReferenceById(voteEntity.authId)
    )
    votedPhotosRepository.addVotedPhotoInBatch({
      batch,
      userAuthId: voteEntity.authId,
      photoId: photoReference.id,
      photoData: photo,
      voteData: voteEntity
    })
    batch.update(contestReference, {
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      totalVotesCount: admin.firestore.FieldValue.increment(1)
    })

    if (photo.authId === voteEntity.authId) {
      // 自分の写真に投票をした場合は通知を作成しない
      await batch.commit()
      return
    }

    batch.set(
      notificationRepository
        .getNotificationCollectionReference(photo.authId)
        .doc(),
      notificationRepository.getNotificationDataForCreate({
        notificationType: 'vote',
        photoReference: photoReference,
        photoImageInfo: photo.photoImageInfo,
        fromUser: {
          username: voteEntity.username,
          userId: voteEntity.userId,
          reference: userRepository.getUserDocumentReferenceById(
            voteEntity.authId
          )
        }
      })
    )

    await batch.commit()
    await this.messagingService?.sendReactionReceivedMessage({
      photoReference: photoReference,
      photo: photo,
      fromUsername: voteEntity.username,
      reactionType: 'vote'
    })
  }
}
