export interface ILike {
  readonly createdAt: FirestoreTimestamp
  readonly updatedAt: FirestoreTimestamp
  readonly authId: string
  readonly userId: string
  readonly username: string
  readonly contestReference: FirestoreDocumentReference
}
