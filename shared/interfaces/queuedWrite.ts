export type QueuedState = 'PENDING' | 'DELIVERED' | 'FAILED'

export type TQueuedWrite = {
  readonly state: QueuedState
  readonly deliverTime: FirestoreTimestamp
  readonly data: { [key: string]: any }
  readonly collection: string
  readonly id?: string
  readonly serverTimestampFields: string[]
  readonly invalidAfterTime?: FirestoreTimestamp
  readonly error?: { [key: string]: any }
}
