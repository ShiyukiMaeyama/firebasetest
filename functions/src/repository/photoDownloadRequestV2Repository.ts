import { PhotoDownloadRequestV2 } from '../models/photoDownloadRequestV2'
import { PhotoDownloadRequestV2DocumentData } from '../shared-camecon/interfaces/photoDownloadRequestV2'
import { firestore } from 'firebase-admin'
import DocumentReference = firestore.DocumentReference

export class PhotoDownloadRequestV2Repository {
  constructor(private readonly firestore: FirebaseFirestore.Firestore) {}

  async update(downloadRequest: PhotoDownloadRequestV2) {
    const { contestId, requestId, ...data } = downloadRequest.dto

    const docRef = this.firestore.doc(
      `/businessContests/${contestId}/photoDownloadRequestsV2/${requestId}`
    ) as DocumentReference<PhotoDownloadRequestV2DocumentData>

    await docRef.update({
      ...data,
      updatedAt: firestore.FieldValue.serverTimestamp()
    })
  }
}
