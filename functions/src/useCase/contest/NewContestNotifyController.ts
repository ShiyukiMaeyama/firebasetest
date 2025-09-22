import { firestore } from '../../firebaseConstant'
import BusinessContestRepository from '../../repository/businessContestRepository'
import { MessagingService } from '../notification/MessagingService'
import { ContestRepository } from './ContestRepository'
import BusinessUserRepository from '../../repository/businessUserRepository'
import { NotificationRepository } from '../notification/NotificationRepository'

export class NewContestNotifyController {
  private readonly contestRepository: ContestRepository
  private readonly businessUserRepository: BusinessUserRepository
  private readonly businessContestRepository: BusinessContestRepository
  private readonly notificationRepository: NotificationRepository
  private readonly messagingService: MessagingService

  constructor() {
    this.contestRepository = new ContestRepository(firestore)
    this.businessContestRepository = new BusinessContestRepository(firestore)
    this.businessUserRepository = new BusinessUserRepository(firestore)
    this.notificationRepository = new NotificationRepository(firestore)
    this.messagingService = new MessagingService()
  }

  /**
   * その日が開催日のコンテストをプッシュ通知で知らせる
   */
  async sendNewContestsPushNotifications() {
    const officialContests =
      await this.contestRepository.fetchContestsStartingToday()
    const businessContests =
      await this.businessContestRepository.fetchContestsStartingToday()

    await this.messagingService.sendNewContestsMessage({
      officialContests,
      businessContests
    })

    // ビジネスユーザーをフォローしているユーザー宛に新規コンテストのお知らせ通知を送信
    for (const businessContest of businessContests) {
      const followers =
        await this.businessUserRepository.fetchBusinessUserFollowers(
          businessContest.publisher.userReference
        )
      await this.notificationRepository.createNewBusinessContestNotifications({
        authIds: followers.map((follower) => follower.userReference.id),
        businessContest
      })
    }
  }
}
