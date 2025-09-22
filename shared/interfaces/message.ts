export interface IMessage {
  readonly createdAt: FirestoreTimestamp
  readonly updatedAt: FirestoreTimestamp
  readonly text: string
  readonly senderAuthId: string
}
