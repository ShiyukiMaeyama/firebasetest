export interface IVote {
  createdAt: FirestoreTimestamp
  readonly authId: string
  readonly userId: string
  readonly username: string
  readonly contestReference: FirestoreDocumentReference
}
