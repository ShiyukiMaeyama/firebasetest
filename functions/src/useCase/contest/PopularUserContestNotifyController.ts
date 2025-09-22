import { firestore } from '../../firebaseConstant'
import { MessagingService } from '../notification/MessagingService'
import { UserContestRepository } from './UserContestRepository'

export class PopularUserContestNotifyController {
  private readonly maxPopularContestsPerQuery: number = 3
  private readonly userContestRepository: UserContestRepository
  private readonly messagingService: MessagingService

  constructor() {
    this.userContestRepository = new UserContestRepository(firestore)
    this.messagingService = new MessagingService()
  }

  /**
   * 人気コンテストトップ３を通知で知らせる
   */
  async sendNewContestsPushNotifications() {
    const popularUserContests =
      await this.userContestRepository.fetchPopularUserContests({
        limit: this.maxPopularContestsPerQuery
      })
    await this.messagingService.sendPopularUserContestsMessage({
      popularUserContests
    })
  }
}
