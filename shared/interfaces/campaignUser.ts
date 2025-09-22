export interface ICampaignUser {
  readonly createdAt: FirestoreTimestamp
  readonly updatedAt: FirestoreTimestamp
  readonly userReference: FirestoreDocumentReference
  readonly contestReference?: FirestoreDocumentReference
  readonly photoReference?: FirestoreDocumentReference
}
