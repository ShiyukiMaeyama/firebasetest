export interface IFcmToken {
  readonly createdAt: FirestoreTimestamp
  readonly updatedAt: FirestoreTimestamp
  readonly userReference: FirestoreDocumentReference
  readonly fcmTokens: string[]
}
