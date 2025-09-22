import * as FirestoreKey from '../firestoreKeys'
import * as admin from 'firebase-admin'
import { IPhotoDownloadRequest } from '../shared-camecon/interfaces/photoDownloadRequest'

export class PhotoDownloadRequestRepository {
  private readonly firestore: FirebaseFirestore.Firestore

  constructor(firestore: FirebaseFirestore.Firestore) {
    this.firestore = firestore
  }

  async updatePhotoDownloadRequest({
    authId,
    contestReference,
    zipFilePath
  }: {
    authId: string
    contestReference: FirestoreDocumentReference
    zipFilePath?: string
  }): Promise<void> {
    const updateFields: Partial<IPhotoDownloadRequest> = {
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      emailSentAt: admin.firestore.FieldValue.serverTimestamp(),
      status: zipFilePath ? 'sent' : 'error',
      ...(zipFilePath && { zipFilePath })
    }
    await contestReference
      .collection(FirestoreKey.PhotoDownloadRequests)
      .doc(authId)
      .update(updateFields)
  }
}
