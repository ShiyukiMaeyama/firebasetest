export interface IReport {
  createdAt: FirestoreTimestamp
  updatedAt: FirestoreTimestamp
  userReference: FirestoreDocumentReference
  reportedUserReference: FirestoreDocumentReference | null
  reportedPhotoReference: FirestoreDocumentReference | null
  reason: string
}
