import { ISubscription } from '../../shared-camecon/interfaces/subscription'
import { toDateFromTimestamp } from '../../firebaseConstant'
import BusinessUserRepository from '../../repository/businessUserRepository'
import { SubscriptionRepository } from './SubscriptionRepository'

export default class SubscriptionCreateController {
  private firestore: FirebaseFirestore.Firestore
  private subscriptionRepository: SubscriptionRepository
  private before: FirebaseFirestore.QueryDocumentSnapshot
  private after: FirebaseFirestore.QueryDocumentSnapshot

  // /paymentCustomers/{authId}/subscriptions/{subscriptionId}
  constructor(
    before: FirebaseFirestore.QueryDocumentSnapshot,
    after: FirebaseFirestore.QueryDocumentSnapshot
  ) {
    this.firestore = after.ref.firestore
    this.before = before
    this.after = after
    this.subscriptionRepository = new SubscriptionRepository(after.ref.parent)
  }

  /**
   * 更新してたたらチケット付与
   */
  async onUpdate() {
    const beforeData = this.before.data() as ISubscription
    const afterData = this.after.data() as ISubscription
    const beforeEnd = toDateFromTimestamp(beforeData.current_period_end)
    const afterEnd = toDateFromTimestamp(afterData.current_period_end)
    if (
      afterData.status !== 'active' ||
      beforeEnd.getTime() >= afterEnd.getTime()
    ) {
      return
    }
    const businessUserRepository = new BusinessUserRepository(this.firestore)
    const user = await businessUserRepository.getBusinessUserByAuthId(
      this.subscriptionRepository.authId
    )
    if (!user) {
      throw new Error(`no user ${this.subscriptionRepository.authId}`)
    }
    await businessUserRepository.giveTicket({
      authId: this.subscriptionRepository.authId,
      ticketCount: afterData.quantity,
      snapshotCreateTime: this.after.updateTime
    })
  }
}
