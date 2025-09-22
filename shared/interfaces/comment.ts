export interface IComment {
  readonly createdAt: FirestoreTimestamp
  readonly updatedAt: FirestoreTimestamp
  readonly contestReference: FirestoreDocumentReference
  readonly userReference: FirestoreDocumentReference
  readonly photoReference: FirestoreDocumentReference
  readonly userId: string
  readonly username: string
  readonly comment: string
  readonly likers: string[]
}
