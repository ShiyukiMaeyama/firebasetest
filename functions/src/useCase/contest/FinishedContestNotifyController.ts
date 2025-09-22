import { EmailService } from '../notification/EmailService'
import { MessagingService } from '../notification/MessagingService'
import { UserContestRepository } from './UserContestRepository'
import { NotificationRepository } from '../notification/NotificationRepository'

export class FinishedContestNotifyController {
  private readonly userContestRepository: UserContestRepository
  private readonly messagingService: MessagingService
  private readonly emailService: EmailService
  private readonly notificationRepository: NotificationRepository

  constructor({
    userContestRepository,
    messagingService,
    emailService,
    notificationRepository
  }: {
    userContestRepository: UserContestRepository
    messagingService: MessagingService
    emailService: EmailService
    notificationRepository: NotificationRepository
  }) {
    this.userContestRepository = userContestRepository
    this.messagingService = messagingService
    this.emailService = emailService
    this.notificationRepository = notificationRepository
  }

  /**
   * 前日が終了日のコンテストとその参加者を取得し、通知とメールとプッシュ通知を送る
   */
  async sendFinishedContestsPushNotifications() {
    const finishedContests =
      await this.userContestRepository.getYesterdayEndedContests()
    for (const contestWithRef of finishedContests) {
      const photos =
        await this.userContestRepository.getContestsPhotosByReference(
          contestWithRef.ref
        )
      const posterAuthIdsSet = new Set(photos.map((photo) => photo.authId))
      const posterAuthIds = [...posterAuthIdsSet]
      await this.notificationRepository.createFinishedUserContestNotifications({
        authIds: posterAuthIds,
        userContest: contestWithRef.contest
      })
      await this.messagingService.sendContestFinishedMessage({
        authIds: posterAuthIds,
        userContest: contestWithRef.contest
      })
      await this.emailService.sendUserContestFinishedEmail({
        authIds: posterAuthIds,
        userContest: contestWithRef.contest
      })
    }
  }
}
