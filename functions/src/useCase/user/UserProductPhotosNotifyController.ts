import FcmTokenRepository from '../notification/FcmTokenRepository'
import { MessagingService } from '../notification/MessagingService'
import { UserProductRepository } from './UserProductRepository'

export class UserProductPhotosNotifyController {
  private readonly fcmTokenRepository: FcmTokenRepository
  private readonly messagingService: MessagingService

  constructor() {
    this.fcmTokenRepository = new FcmTokenRepository()
    this.messagingService = new MessagingService()
  }

  /**
   * その日が開催日のコンテストをプッシュ通知で知らせる
   */
  async sendUserProductPushNotifications(): Promise<void> {
    const fcmTokens = await this.fcmTokenRepository.fetchAllFcmTokens()

    for (const fcmToken of fcmTokens) {
      const randomUserProduct = await new UserProductRepository(
        fcmToken.userReference.id
      ).fetchRandomUserProduct()
      if (!randomUserProduct) {
        continue
      }
      await this.messagingService.sendProductPhotosMessage({
        fcmToken,
        productId: randomUserProduct.productId,
        product: randomUserProduct.product
      })
    }
  }
}
