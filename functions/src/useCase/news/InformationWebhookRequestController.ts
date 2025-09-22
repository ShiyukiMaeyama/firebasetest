import * as functions from 'firebase-functions'
import { HttpsError } from 'firebase-functions/lib/providers/https'
import { FirebaseConfig } from '../../@types/firebaseConfig'
import { IInformation } from '../../shared-camecon/interfaces/information'
import { MessagingService } from '../notification/MessagingService'
import { NotificationRepository } from '../notification/NotificationRepository'
import { UserRepository } from '../user/UserRepository'

type MicroCmsContentStatus = 'DRAFT' | 'PUBLISH'

type MicroCmsInformationWebhookData = {
  service: string
  api: string
  id: string
  type: 'edit' | 'new' | 'delete'
  contents: {
    new: {
      id: string
      status: MicroCmsContentStatus[]
      publishValue: IInformation
    } | null
    old: {
      id: string
      status: MicroCmsContentStatus[]
    } | null
  }
}

export default class InformationWebhookRequestController {
  private readonly messagingService: MessagingService
  private readonly notificationRepository: NotificationRepository
  private readonly userRepository: UserRepository

  constructor({
    messagingService,
    notificationRepository,
    userRepository
  }: {
    messagingService: MessagingService
    notificationRepository: NotificationRepository
    userRepository: UserRepository
  }) {
    this.messagingService = messagingService
    this.notificationRepository = notificationRepository
    this.userRepository = userRepository
  }

  async onRequest(
    request: functions.https.Request,
    response: functions.Response
  ) {
    const firebaseConfig = functions.config() as FirebaseConfig
    if (request.query.auth !== firebaseConfig.microcms.webhookAuth) {
      throw new HttpsError('permission-denied', 'Access forbidden')
    }
    const webhookData = request.body as MicroCmsInformationWebhookData

    if (
      !this.isInformationJustPublished(webhookData) ||
      !webhookData.contents.new
    ) {
      // 新規作成じゃない場合は何もしない
      return
    }

    // ユーザー全員にプッシュ通知を送る
    await this.messagingService.sendNewInformationMessage({
      information: webhookData.contents.new.publishValue
    })

    // ユーザー全員に公式お知らせの通知を送る
    const allUsers = await this.userRepository.fetchAllUsers()
    await this.notificationRepository.createInformationNotifications({
      information: webhookData.contents.new.publishValue,
      users: allUsers
    })
  }

  private isInformationJustPublished(
    webhookData: MicroCmsInformationWebhookData
  ): boolean {
    return (
      (webhookData.contents.old?.status.includes('DRAFT') &&
        webhookData.contents.new?.status.includes('PUBLISH')) ||
      webhookData.type === 'new'
    )
  }
}
