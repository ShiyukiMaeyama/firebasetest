export interface PhotoDownloadRequestV2DocumentData {
  status: 'sent' | 'pending'
  photoIds: string[]
  requestedAt: FirestoreTimestamp
  zipFilePath: string | null
  emailSentAt: FirestoreTimestamp | null
  createdAt: FirestoreTimestamp
  updatedAt: FirestoreTimestamp
}
