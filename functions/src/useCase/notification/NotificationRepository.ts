import * as FirestoreKey from '../../firestoreKeys'
import admin from 'firebase-admin'
import {
  FromUser,
  INotification,
  VerifiedContest
} from '../../shared-camecon/interfaces/notification'
import { IComment } from '../../shared-camecon/interfaces/comment'
import { IPhoto } from '../../shared-camecon/interfaces/photo'
import { NotificationType } from '../../shared-camecon/types/notificationType'
import { IImageInfo } from '../../shared-camecon/types/imageInfo'
import { Award } from '../../shared-camecon/types/award'
import { IInformation } from '../../shared-camecon/interfaces/information'
import { IUser } from '../../shared-camecon/interfaces/user'
import { commitInfiniteBatch } from '../../utils/batchUtils'
import { ICampaign } from '../../shared-camecon/interfaces/campaign'
import {
  IBusinessContest,
  IUserContest
} from '../../shared-camecon/interfaces/contest'
import { IMessage } from '../../shared-camecon/interfaces/message'

export class NotificationRepository {
  private readonly firestore: FirebaseFirestore.Firestore

  constructor(firestore: FirebaseFirestore.Firestore) {
    this.firestore = firestore
  }

  getNotificationCollectionReference(authId: string) {
    return this.firestore
      .collection(FirestoreKey.Users)
      .doc(authId)
      .collection(FirestoreKey.Notifications)
  }

  getNotificationDataForCreate(payload: {
    notificationType: NotificationType
    photoReference: FirestoreDocumentReference
    photoImageInfo: IImageInfo
    fromUser: FromUser
  }): INotification {
    return {
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      notificationType: payload.notificationType,
      photoReference: payload.photoReference,
      photoImageInfo: payload.photoImageInfo,
      fromUser: payload.fromUser
    }
  }

  async createCommentLikedNotification(payload: {
    comment: IComment
    photo: IPhoto
    fromUser: FromUser
  }) {
    const notificationData = this.getNotificationDataForCreate({
      notificationType: 'commentLiked',
      photoReference: payload.comment.photoReference,
      photoImageInfo: payload.photo.photoImageInfo,
      fromUser: payload.fromUser
    })
    await this.createNotification(
      payload.comment.userReference.id,
      notificationData
    )
  }

  async createReferralNotification(authId: string) {
    const notificationData: INotification = {
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      notificationType: 'referral'
    }
    await this.createNotification(authId, notificationData)
  }

  createLoginBonusNotificationInBatch(payload: {
    batch: FirebaseFirestore.WriteBatch
    authId: string
    loginBonusVoteCount: number
  }) {
    const notificationData: INotification = {
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      notificationType: 'loginBonus',
      loginBonusVoteCount: payload.loginBonusVoteCount
    }
    this.createNotificationInBatch(
      payload.batch,
      payload.authId,
      notificationData
    )
  }

  createAwardNotificationInBatch(payload: {
    batch: FirebaseFirestore.WriteBatch
    photoReference: FirestoreDocumentReference
    photoPosterAuthId: string
    photoTitle: string
    photoImageInfo: IImageInfo
    photoAward: Award
  }): void {
    const notificationData: INotification = {
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      notificationType: 'awardReceived',
      awardPhoto: {
        photoTitle: payload.photoTitle,
        photoAward: payload.photoAward,
        photoImageInfo: payload.photoImageInfo,
        photoReference: payload.photoReference
      }
    }
    this.createNotificationInBatch(
      payload.batch,
      payload.photoPosterAuthId,
      notificationData
    )
  }

  createConversationMessageNotificationInBatch({
    batch,
    authId,
    fromUser,
    conversationMessage
  }: {
    batch: FirebaseFirestore.WriteBatch
    authId: string
    fromUser: FromUser
    conversationMessage: IMessage
  }): void {
    const notificationData: INotification = {
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      notificationType: 'conversationMessage',
      fromUser,
      conversationMessage
    }
    this.createNotificationInBatch(batch, authId, notificationData)
  }

  async createNotification(authId: string, notificationData: INotification) {
    await this.getNotificationCollectionReference(authId).add(notificationData)
  }

  createCommentNotificationInBatch(
    batch: FirebaseFirestore.WriteBatch,
    authId: string,
    photo: IPhoto,
    comment: IComment,
    notificationType: NotificationType
  ) {
    const notificationData: INotification = {
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      notificationType: notificationType,
      photoReference: comment.photoReference,
      photoImageInfo: photo.photoImageInfo,
      fromUser: {
        username: comment.username,
        userId: comment.userId,
        reference: comment.userReference
      }
    }
    this.createNotificationInBatch(batch, authId, notificationData)
  }

  createContestVerifiedNotificationInBatch(payload: {
    batch: FirebaseFirestore.WriteBatch
    authId: string
    verifiedContest: VerifiedContest
  }): void {
    const notificationData: INotification = {
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      notificationType: 'contestVerified',
      verifiedContest: payload.verifiedContest
    }
    this.createNotificationInBatch(
      payload.batch,
      payload.authId,
      notificationData
    )
  }

  createFollowedNotificationInBatch(payload: {
    batch: FirebaseFirestore.WriteBatch
    authId: string
    fromUser: FromUser
  }) {
    const notificationData: INotification = {
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      notificationType: 'followed',
      fromUser: payload.fromUser
    }
    this.createNotificationInBatch(
      payload.batch,
      payload.authId,
      notificationData
    )
  }

  createNotificationInBatch(
    batch: FirebaseFirestore.WriteBatch,
    authId: string,
    notification: INotification
  ) {
    const notificationDocumentReference =
      this.getNotificationCollectionReference(authId).doc()
    batch.set(notificationDocumentReference, notification)
  }

  // ユーザー全員に公式お知らせの通知を送る
  async createInformationNotifications({
    information,
    users
  }: {
    information: IInformation
    users: IUser[]
  }) {
    const notificationData: INotification = {
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      notificationType: 'information',
      information: {
        id: information.id,
        title: information.title
      }
    }

    const notificationReferences = users
      .filter((user) => !!user.authId)
      .map((user) => this.getNotificationCollectionReference(user.authId).doc())

    const batchOperations = notificationReferences.map(
      (notificationRef) => (batch: FirebaseFirestore.WriteBatch) =>
        batch.set(notificationRef, notificationData)
    )

    // 各operationで FieldValueが2個あるので、batchの合計の処理の数が５００を超えないように１５０ずつcommitする必要がある
    const batchSize = 150

    await commitInfiniteBatch(this.firestore, batchOperations, 150)
  }

  createCampaignNotificationInBatch({
    batch,
    authId,
    campaign
  }: {
    batch: FirebaseFirestore.WriteBatch
    authId: string
    campaign: ICampaign
  }): void {
    const notificationData: INotification = {
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      notificationType: 'campaign',
      campaign
    }
    this.createNotificationInBatch(batch, authId, notificationData)
  }

  async createNewBusinessContestNotifications({
    authIds,
    businessContest
  }: {
    authIds: string[]
    businessContest: IBusinessContest
  }): Promise<void> {
    const notificationData: INotification = {
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      notificationType: 'newContest',
      newContest: businessContest
    }
    const batchOperations = authIds.map(
      (authId) => (batch: FirebaseFirestore.WriteBatch) => {
        this.createNotificationInBatch(batch, authId, notificationData)
      }
    )
    await commitInfiniteBatch(this.firestore, batchOperations)
  }

  async createFinishedUserContestNotifications({
    authIds,
    userContest
  }: {
    authIds: string[]
    userContest: IUserContest
  }): Promise<void> {
    const notificationData: INotification = {
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      notificationType: 'finishedContest',
      finishedContest: userContest
    }
    const batchOperations = authIds.map(
      (authId) => (batch: FirebaseFirestore.WriteBatch) => {
        this.createNotificationInBatch(batch, authId, notificationData)
      }
    )
    await commitInfiniteBatch(this.firestore, batchOperations, 150)
  }
}
