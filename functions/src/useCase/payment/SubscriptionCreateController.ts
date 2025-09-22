import BusinessUserRepository from '../../repository/businessUserRepository'
import { SubscriptionRepository } from './SubscriptionRepository'

export default class SubscriptionCreateController {
  private readonly reference: FirebaseFirestore.DocumentReference
  private readonly firestore: FirebaseFirestore.Firestore
  private readonly subscriptionRepository: SubscriptionRepository
  private readonly createTime: FirebaseFirestore.Timestamp

  // /paymentCustomers/{authId}/subscriptions/{subscriptionId}
  constructor(
    reference: FirebaseFirestore.DocumentReference,
    createTime: FirebaseFirestore.Timestamp
  ) {
    this.reference = reference
    this.firestore = reference.firestore
    this.subscriptionRepository = new SubscriptionRepository(reference.parent)
    this.createTime = createTime
  }

  /**
   * サブスクするとチケットを１枚付与する
   */
  async onCreate() {
    const businessUserRepository = new BusinessUserRepository(this.firestore)
    await businessUserRepository.giveTicket({
      authId: this.subscriptionRepository.authId,
      ticketCount: 1,
      snapshotCreateTime: this.createTime
    })
  }
}
