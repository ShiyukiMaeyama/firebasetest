export interface IFollower {
  readonly createdAt: FirestoreTimestamp
  readonly updatedAt?: FirestoreTimestamp
  readonly userReference: FirestoreDocumentReference
  readonly authId?: string
  readonly userId?: string
  readonly username?: string
}
