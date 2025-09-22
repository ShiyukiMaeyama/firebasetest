import { IPhoto } from '../shared-camecon/interfaces/photo'
import { chunk } from '../utils/batchUtils'
import * as FirestoreKey from '../firestoreKeys'
import * as admin from 'firebase-admin'

export class PhotoRepository {
  constructor(private _firestore: FirebaseFirestore.Firestore) {}

  async fetchPhotosByIds(
    contestId: string,
    photoIds: string[]
  ): Promise<IPhoto[]> {
    const contestPhotosSnapshot = await this._firestore
      .collection(`businessContests/${contestId}/photos`)
      .get()

    return contestPhotosSnapshot.docs.reduce((sub, doc) => {
      if (photoIds.includes(doc.id)) {
        return [...sub, doc.data() as IPhoto]
      }
      return sub
    }, [] as IPhoto[])
  }
}
