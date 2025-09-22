import { PhotoDownloadRequestStatus } from '../types/photoDownloadRequestStatus'

export interface IPhotoDownloadRequest {
  readonly createdAt: FirestoreTimestamp
  readonly updatedAt: FirestoreTimestamp
  readonly status: PhotoDownloadRequestStatus
  readonly emailSentAt?: FirestoreTimestamp
  readonly zipFilePath?: string
}
