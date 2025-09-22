import { ISubscription } from '../../shared-camecon/interfaces/subscription'

export class SubscriptionRepository {
  private subscriptionsCollection: FirebaseFirestore.CollectionReference

  get authId(): string {
    return this.subscriptionsCollection.parent?.id ?? ''
  }

  constructor(
    subscriptionsCollection: FirebaseFirestore.CollectionReference | null
  ) {
    if (!subscriptionsCollection) {
      throw new Error('no reference')
    }
    this.subscriptionsCollection = subscriptionsCollection
  }

  async fetchSubscriptions(limit?: number): Promise<ISubscription[]> {
    let query = this.subscriptionsCollection.orderBy(
      'current_period_end',
      'desc'
    )
    if (limit) {
      query = query.limit(limit)
    }
    const snapshots = await query.get()
    return snapshots.docs.map((document) => document.data() as ISubscription)
  }

  async fetchLatestSubscription(): Promise<ISubscription | null> {
    const snapshots = await this.subscriptionsCollection
      .orderBy('current_period_end', 'desc')
      .limit(1)
      .get()
    if (snapshots.empty) {
      return null
    }
    return snapshots.docs.map((document) => document.data() as ISubscription)[0]
  }
}
