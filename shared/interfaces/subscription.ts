import { UserRole } from '../types/userRole'

export type SubscriptionType =
  | 'active'
  | 'canceled'
  | 'incomplete'
  | 'incomplete_expired'
  | 'past_due'
  | 'trialing'
  | 'unpaid'

// cf: https://github.com/stripe/stripe-firebase-extensions/blob/master/firestore-stripe-subscriptions/functions/src/interfaces.ts
export interface ISubscription {
  /**
   * Set of key-value pairs that you can attach to an object.
   * This can be useful for storing additional information about the object in a structured format.
   */
  metadata: {
    [name: string]: string
  }
  stripeLink: string
  role: UserRole | null
  quantity: number
  /**
   * Firestore reference to the price for this Subscription.
   */
  price: FirestoreDocumentReference
  /**
   * The status of the subscription object
   */
  status: SubscriptionType
  /**
   * If true the subscription has been canceled by the user and will be deleted at the end of the billing period.
   */
  cancel_at_period_end: boolean
  /**
   * Time at which the object was created.
   */
  created: FirestoreTimestamp
  /**
   * Start of the current period that the subscription has been invoiced for.
   */
  current_period_start: FirestoreTimestamp
  /**
   * End of the current period that the subscription has been invoiced for. At the end of this period, a new invoice will be created.
   */
  current_period_end: FirestoreTimestamp
  /**
   * If the subscription has ended, the timestamp of the date the subscription ended.
   */
  ended_at: FirestoreTimestamp | null
  /**
   * A date in the future at which the subscription will automatically get canceled.
   */
  cancel_at: FirestoreTimestamp | null
  /**
   * If the subscription has been canceled, the date of that cancellation. If the subscription was canceled with `cancel_at_period_end`, `canceled_at` will still reflect the date of the initial cancellation request, not the end of the subscription period when the subscription is automatically moved to a canceled state.
   */
  canceled_at: FirestoreTimestamp | null
  /**
   * If the subscription has a trial, the beginning of that trial.
   */
  trial_start: FirestoreTimestamp | null
  /**
   * If the subscription has a trial, the end of that trial.
   */
  trial_end: FirestoreTimestamp | null
}

/// stripe側のmetadataで設定する商品の種類
export type SubscriptionProductType = 'plan' | 'ticket'
