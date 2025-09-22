import { isEmulator } from '../../functionConstant'
import admin from 'firebase-admin'
import FcmTokenRepository from './FcmTokenRepository'
import { i18n } from '../../utils/Localization'
import { NotificationType } from '../../shared-camecon/types/notificationType'
import { IPhoto } from '../../shared-camecon/interfaces/photo'
import { IBusinessUser, IUser } from '../../shared-camecon/interfaces/user'
import { IContestPreview } from '../../shared-camecon/interfaces/contestPreview'
import { ContestPublisher } from '../../shared-camecon/interfaces/contestPublisher'
import { config } from 'firebase-functions'
import Message = admin.messaging.Message
import { FirebaseConfig } from '../../@types/firebaseConfig'
import { IInformation } from '../../shared-camecon/interfaces/information'
import {
  IBusinessContest,
  IContest,
  IUserContest
} from '../../shared-camecon/interfaces/contest'
import { IFcmToken } from '../../shared-camecon/interfaces/fcmToken'
import { IProduct } from '../../shared-camecon/interfaces/product'
import UserContest from '../../models/userContest'
import { IMessage } from '../../shared-camecon/interfaces/message'

export default interface IMessagingService {
  sendAwardReceivedMessage({
    photoReference,
    photo
  }: {
    photoReference: FirestoreDocumentReference
    photo: IPhoto
  }): Promise<void>

  sendReactionReceivedMessage({
    photoReference,
    photo,
    fromUsername,
    reactionType
  }: {
    photoReference: FirestoreDocumentReference
    photo: IPhoto
    fromUsername: string
    reactionType: 'like' | 'vote'
  }): Promise<void>

  sendCommentReceivedMessage({
    photoReference,
    photo,
    targetAuthId,
    fromUsername,
    notificationType
  }: {
    photoReference: FirestoreDocumentReference
    photo: IPhoto
    targetAuthId: string
    fromUsername: string
    notificationType: NotificationType
  }): Promise<void>

  sendUserContestApprovedMessage({
    contestReference,
    contestTitle,
    contestImagePath,
    publisher
  }: {
    contestReference: FirestoreDocumentReference
    contestTitle: string
    contestImagePath: string
    publisher: ContestPublisher
  }): Promise<void>

  sendUserContestRejectedMessage({
    contestTitle,
    contestImagePath,
    publisher
  }: {
    contestTitle: string
    contestImagePath: string
    publisher: ContestPublisher
  }): Promise<void>

  sendFollowedMessage({
    followedUserAuthId,
    fromUser
  }: {
    followedUserAuthId: string
    fromUser: IUser
  }): Promise<void>

  sendNewInformationMessage({
    information
  }: {
    information: IInformation
  }): Promise<void>

  sendNewContestsMessage({
    officialContests,
    businessContests
  }: {
    officialContests: IContest[]
    businessContests: IBusinessContest[]
  }): Promise<void>

  sendPopularUserContestsMessage({
    popularUserContests
  }: {
    popularUserContests: UserContest[]
  }): Promise<void>

  sendProductPhotosMessage({
    fcmToken,
    productId,
    product
  }: {
    fcmToken: IFcmToken
    productId: string
    product: IProduct
  }): Promise<void>

  sendContestFinishedMessage({
    authIds,
    userContest
  }: {
    authIds: string[]
    userContest: IUserContest
  }): Promise<void>

  sendConversationMessageReceived({
    fromUser,
    toUserAuthId
  }: {
    fromUser: IBusinessUser
    toUserAuthId: string
  }): Promise<void>
}

export class MessagingService implements IMessagingService {
  private readonly repository: FcmTokenRepository
  private readonly locale: string
  private readonly imageDomain: string

  constructor(locale = 'ja') {
    this.repository = new FcmTokenRepository()
    this.locale = locale
    const firebaseConfig = config() as FirebaseConfig
    this.imageDomain = firebaseConfig.root.imageDomain
  }

  /**
   * 賞を受賞した旨を通知
   */
  async sendAwardReceivedMessage({
    photoReference,
    photo
  }: {
    photoReference: FirestoreDocumentReference
    photo: IPhoto
  }) {
    // emulatorだったらメッセージは送らない
    if (isEmulator) {
      return
    }

    const award = i18n.__({
      phrase: `award_${photo.award}`,
      locale: this.locale
    })
    const data = {
      targetPath: this.getPhotoPath({
        photoContestPreview: photo.contest,
        photoId: photoReference.id
      }),
      imagePath: photo.photoImageInfo.path,
      photoReference: photoReference.path
    }
    const message = i18n.__(
      {
        phrase: 'awardReceivedNotificationTitle',
        locale: this.locale
      },
      {
        photoTitle: photo.photoTitle,
        award: award
      }
    )
    await this.sendMessageFromAuthId(message, photo.authId, data)
  }

  async sendConversationMessageReceived({
    fromUser,
    toUserAuthId
  }: {
    fromUser: IBusinessUser
    toUserAuthId: string
  }) {
    // emulatorだったらメッセージは送らない
    if (isEmulator) {
      return
    }

    const data = {
      targetPath: `messages/${fromUser.authId}-${toUserAuthId}`
    }
    const message = i18n.__(
      {
        phrase: 'conversationMessageReceivedNotificationTitle',
        locale: this.locale
      },
      {
        fromUsername: fromUser.username || i18n.__('noUsername', this.locale)
      }
    )
    await this.sendMessageFromAuthId(message, toUserAuthId, data)
  }

  /**
   * 投票された旨を通知
   */
  async sendReactionReceivedMessage({
    photoReference,
    photo,
    fromUsername,
    reactionType
  }: {
    photoReference: FirestoreDocumentReference
    photo: IPhoto
    fromUsername: string
    reactionType: 'like' | 'vote'
  }) {
    // emulatorだったらメッセージは送らない
    if (isEmulator) {
      return
    }

    const message = i18n.__(
      {
        phrase:
          reactionType === 'like'
            ? 'likeNotificationTitle'
            : 'voteNotificationTitle',
        locale: this.locale
      },
      {
        username:
          fromUsername ||
          i18n.__({
            phrase: 'noUsername',
            locale: this.locale
          })
      }
    )
    const data = {
      targetPath: this.getPhotoPath({
        photoId: photoReference.id,
        photoContestPreview: photo.contest
      }),
      imagePath: photo.photoImageInfo.path,
      photoReference: photoReference.path
    }
    await this.sendMessageFromAuthId(message, photo.authId, data)
  }

  /**
   * コメントされたら通知する
   */
  async sendCommentReceivedMessage({
    photoReference,
    photo,
    targetAuthId,
    fromUsername,
    notificationType
  }: {
    photoReference: FirestoreDocumentReference
    photo: IPhoto
    targetAuthId: string
    fromUsername: string
    notificationType: NotificationType
  }): Promise<void> {
    // emulatorだったらメッセージは送らない
    if (isEmulator) {
      return
    }

    const phrase =
      notificationType === 'comment'
        ? 'commentNotificationTitle'
        : notificationType === 'afterOwnComment'
        ? 'afterOwnCommentNotificationTitle'
        : null
    if (!phrase) {
      return
    }

    const message = i18n.__(
      {
        phrase,
        locale: this.locale
      },
      {
        username: fromUsername
      }
    )
    const data = {
      targetPath: this.getPhotoPath({
        photoContestPreview: photo.contest,
        photoId: photoReference.id
      }),
      imagePath: photo.photoImageInfo.path,
      photoReference: photoReference.path
    }
    await this.sendMessageFromAuthId(message, targetAuthId, data)
  }

  /**
   * コンテストが承認された通知を送る
   */
  async sendUserContestApprovedMessage({
    contestReference,
    contestTitle,
    contestImagePath,
    publisher
  }: {
    contestReference: FirestoreDocumentReference
    contestTitle: string
    contestImagePath: string
    publisher: ContestPublisher
  }) {
    // emulatorだったらメッセージは送らない
    if (isEmulator) {
      return
    }

    const message = i18n.__(
      {
        phrase: 'contestVerifiedNotificationTitle',
        locale: this.locale
      },
      {
        contestTitle: contestTitle
      }
    )
    const data = {
      targetPath: `user/${publisher.userId}/contest/${contestReference.id}`,
      imagePath: contestImagePath,
      contestReference: contestReference.path
    }
    await this.sendMessageFromAuthId(message, publisher.userReference.id, data)
  }
  /**
   * コンテストが却下された通知を送る
   */
  async sendUserContestRejectedMessage({
    contestTitle,
    contestImagePath,
    publisher
  }: {
    contestTitle: string
    contestImagePath: string
    publisher: ContestPublisher
  }) {
    // emulatorだったらメッセージは送らない
    if (isEmulator) {
      return
    }
    const message = i18n.__(
      {
        phrase: 'contestRejectedNotificationTitle',
        locale: this.locale
      },
      {
        contestTitle: contestTitle
      }
    )
    const data = {
      targetPath: `user/${publisher.userId}`,
      imagePath: contestImagePath,
      userPath: publisher.userReference.path
    }
    await this.sendMessageFromAuthId(message, publisher.userReference.id, data)
  }
  /**
   * フォローされたら通知を送る
   */
  async sendFollowedMessage({
    followedUserAuthId,
    fromUser
  }: {
    followedUserAuthId: string
    fromUser: IUser
  }) {
    // emulatorだったらメッセージは送らない
    if (isEmulator) {
      return
    }
    const message = i18n.__(
      {
        phrase: 'followedTitle',
        locale: this.locale
      },
      {
        username:
          fromUser.username ||
          i18n.__({
            phrase: 'noUsername',
            locale: this.locale
          })
      }
    )
    const data = {
      targetPath: `user/${fromUser.userId}`,
      imagePath: fromUser.userImageInfo?.path || '',
      userPath: `users/${fromUser.userId}`
    }
    await this.sendMessageFromAuthId(message, followedUserAuthId, data)
  }

  /**
   * FcmTokenを持っているユーザー全員に新規お知らせの通知を送る
   */
  async sendNewInformationMessage({
    information
  }: {
    information: IInformation
  }): Promise<void> {
    // emulatorだったらメッセージは送らない
    if (isEmulator) {
      return
    }
    const data = {
      targetPath: `information/${information.id}`
    }
    const fcmTokens = await this.repository.fetchAllFcmTokens()
    const flattenedFcmTokens = fcmTokens
      .map((token) => token.fcmTokens)
      .reduce((result, current) => result.concat(current), [])
    await this.sendMessage(information.title, flattenedFcmTokens, data)
  }

  /**
   * 休眠ユーザーに通知を送る
   */
  async sendInactiveUsersMessage({ users }: { users: IUser[] }): Promise<void> {
    // emulatorだったらメッセージは送らない
    if (isEmulator) {
      return
    }
    const data = {
      targetPath: `/?from=inactiveNotification`
    }
    const usersAuthIds = users.map((user) => user.authId)
    const fcmTokens = await this.repository.fetchMultipleAuthIdsFcmTokens(
      usersAuthIds
    )
    const title = i18n.__({
      phrase: 'inactiveUserNotificationTitle',
      locale: this.locale
    })
    await this.sendMessage(title, fcmTokens, data)
  }

  /**
   * FcmTokenを持っているユーザー全員に新規コンテストの通知を送る
   */
  async sendNewContestsMessage({
    officialContests,
    businessContests
  }: {
    officialContests: IContest[]
    businessContests: IBusinessContest[]
  }): Promise<void> {
    // emulatorだったらメッセージは送らない
    if (isEmulator) {
      return
    }

    const fcmTokens = await this.repository.fetchAllFcmTokens()
    const flattenedFcmTokens = fcmTokens
      .map((token) => token.fcmTokens)
      .reduce((result, current) => result.concat(current), [])

    // 各公式コンテストのための通知
    for (const officialContest of officialContests) {
      const data = {
        targetPath: `contest/${officialContest.contestId}`,
        imagePath: officialContest.contestImageInfo.path
      }
      const message = `「${officialContest.contestTitle}」コンテストが今日から始まります！`
      await this.sendMessage(message, flattenedFcmTokens, data)
    }

    // 各ビジネスコンテストのための通知
    for (const businessContest of businessContests) {
      const data = {
        targetPath: `business-contest/${businessContest.contestId}`,
        imagePath: businessContest.contestImageInfo.path
      }
      const message = `「${businessContest.contestTitle}」コンテストが今日から始まります！`
      await this.sendMessage(message, flattenedFcmTokens, data)
    }
  }

  /**
   * FcmTokenを持っているユーザー全員に人気のユーザーコンテストの通知を送る
   */
  async sendPopularUserContestsMessage({
    popularUserContests
  }: {
    popularUserContests: UserContest[]
  }): Promise<void> {
    if (isEmulator || !popularUserContests.length) {
      return
    }

    const fcmTokens = await this.repository.fetchAllFcmTokens()
    const flattenedFcmTokens = fcmTokens
      .map((token) => token.fcmTokens)
      .reduce((result, current) => result.concat(current), [])

    const popularContestTitles: string = popularUserContests
      .map((contest) => `「${contest.contestTitle}」`)
      .join()

    const data = {
      targetPath: `contests/user?type=popular`,
      imagePath: popularUserContests[0].contestImageInfo.path
    }

    const message = `${popularContestTitles}が盛り上がってます🔥 チェックしてみよう！`
    await this.sendMessage(message, flattenedFcmTokens, data)
  }

  /**
   * FcmTokenを持っているユーザー全員に持っている商品の写真を見るためのURLを送る
   */
  async sendProductPhotosMessage({
    fcmToken,
    productId,
    product
  }: {
    fcmToken: IFcmToken
    productId: string
    product: IProduct
  }): Promise<void> {
    const message = i18n.__(
      {
        phrase: 'seeProductPhotoNotificationTitle',
        locale: this.locale
      },
      {
        productName: product.productName
      }
    )
    const data = {
      targetPath: `products/${productId}`,
      imagePath: product.mainImage?.path || ''
    }
    await this.sendMessage(message, fcmToken.fcmTokens, data)
  }

  async sendContestFinishedMessage({
    authIds,
    userContest
  }: {
    authIds: string[]
    userContest: IUserContest
  }): Promise<void> {
    const fcmTokens = await this.repository.fetchMultipleAuthIdsFcmTokens(
      authIds
    )
    const message = i18n.__(
      {
        phrase: 'contestFinishedNotificationTitle',
        locale: this.locale
      },
      {
        contestTitle: userContest.contestTitle
      }
    )
    const data = {
      targetPath: `user/${userContest.publisher.userId}/contest/${userContest.contestId}`,
      imagePath: userContest.contestImageInfo.path
    }

    await this.sendMessage(message, fcmTokens, data)
  }

  private async sendMessageFromAuthId(
    message: string,
    authId: string,
    data: { [key: string]: any } = {}
  ) {
    const fcmToken = await this.repository.fetchFcmTokens(authId)
    if (!fcmToken) {
      return
    }
    await this.sendMessage(message, fcmToken.fcmTokens, data)
  }

  private async sendMessage(
    body: string,
    registrationTokens?: string[] | null,
    data: { [key: string]: any } = {}
  ) {
    // emulatorだったらメッセージは送らない
    if (isEmulator || !registrationTokens || registrationTokens.length === 0) {
      return
    }

    let imageUrl: string | undefined = undefined
    if (!!data.imagePath && typeof data.imagePath === 'string') {
      imageUrl = `https://${this.imageDomain}/${data.imagePath}`
    }
    const messages = registrationTokens?.map((token) => {
      const message: Message = {
        token: token,
        notification: {
          body: body
        },
        apns: {
          payload: {
            aps: {
              mutableContent: true,
              contentAvailable: true
            }
          }
        },
        data: data
      }
      if (imageUrl) {
        message.android = {
          notification: { imageUrl: imageUrl }
        }
        message.apns!.fcmOptions = { imageUrl: imageUrl }
        message.notification!.imageUrl = imageUrl
      }
      return message
    })
    // 500件までしか送れない
    while (messages.length) {
      const spliceMessages = messages.splice(0, 500)
      // sendToDeviceは古いAPI使っていて画像送れないのでこっちでおくる
      await admin.messaging().sendAll(spliceMessages)
    }
  }

  private getPhotoPath({
    photoContestPreview,
    photoId
  }: {
    photoContestPreview: IContestPreview
    photoId: string
  }) {
    const contestId = photoContestPreview.contestId
    const contestPhotoPath = `${contestId}/photo/${photoId}`
    switch (photoContestPreview.contestType) {
      case 'business':
        return `business-contest/${contestPhotoPath}`
      case 'official':
        return `contest/${contestPhotoPath}`
      case 'user':
        return `user/${photoContestPreview.contestPublisher?.userId}/contest/${contestPhotoPath}`
      case 'pending':
        return ''
    }
  }
}
