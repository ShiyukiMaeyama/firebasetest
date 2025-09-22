import * as admin from 'firebase-admin'
import * as FirestoreKey from '../firestoreKeys'
import { commitInfiniteBatch } from '../utils/batchUtils'

export default class UserPhotoRepository {
  readonly firestore: FirebaseFirestore.Firestore

  constructor(firestore: FirebaseFirestore.Firestore) {
    this.firestore = firestore
  }

  // ユーザーの全ての写真にPosterDeletedAtを追加する。（ユーザーが退会した場合に呼ばれる）
  async addUserPhotosDeletedAt(authId: string): Promise<void> {
    const snapshot = await this.firestore
      .collectionGroup(FirestoreKey.Photos)
      .where('authId', '==', authId)
      .get()

    const batchOperations = snapshot.docs.map(
      (doc) => (batch: FirebaseFirestore.WriteBatch) => {
        batch.update(doc.ref, {
          posterDeletedAt: admin.firestore.FieldValue.serverTimestamp()
        })
      }
    )
    await commitInfiniteBatch(this.firestore, batchOperations)
  }
}
