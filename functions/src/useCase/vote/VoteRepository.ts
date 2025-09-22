import moment from 'moment-timezone'
import * as FirestoreKey from '../../firestoreKeys'
import { Votes } from '../../firestoreKeys'
import { BaseEntity } from '../../shared-camecon/interfaces/baseEntity'
import { IPhoto } from '../../shared-camecon/interfaces/photo'
import { FirebaseFirestore } from '@firebase/firestore-types'
import { IVote } from '../../shared-camecon/interfaces/vote'
import admin from 'firebase-admin'
import { HttpsError } from 'firebase-functions/lib/providers/https'
import { IUser } from '../../shared-camecon/interfaces/user'
import { commitInfiniteBatch } from '../../utils/batchUtils'

moment.tz.setDefault('Asia/Tokyo')

export class VoteRepository {
  private firestore: FirebaseFirestore.Firestore

  constructor(firestore: FirebaseFirestore.Firestore) {
    this.firestore = firestore
  }

  getVotesCollection(
    photoReferencePath: string
  ): FirebaseFirestore.CollectionReference {
    return this.firestore.collection(`${photoReferencePath}/${Votes}`)
  }

  getContestReferenceFromPhotoReference(
    photoReferencePath: string
  ): FirebaseFirestore.DocumentReference | null {
    return this.firestore.doc(photoReferencePath).parent.parent
  }

  getPhotoDocumentReference(
    voteDocumentReference: FirebaseFirestore.DocumentReference
  ) {
    const photoDocumentReference = voteDocumentReference.parent.parent
    if (!photoDocumentReference) {
      throw Error('No photo reference found for this vote')
    }
    return photoDocumentReference
  }

  async getVotesSinceYesterdaySnapshot() {
    const yesterday = moment().subtract(1, 'day').toDate()
    const now = moment().toDate()
    return await this.firestore
      .collectionGroup(FirestoreKey.Votes)
      .where('createdAt', '>=', yesterday)
      .where('createdAt', '<=', now)
      .get()
  }

  /**
   * 一括投票する
   */
  async setVotes(photos: BaseEntity<IPhoto>[], user: IUser): Promise<void> {
    const batchOperations = photos.map(
      (photo) => (batch: FirebaseFirestore.WriteBatch) => {
        const contestReference = this.getContestReferenceFromPhotoReference(
          photo.referencePath
        )
        if (!contestReference) {
          throw new HttpsError(
            'data-loss',
            `invalid photo reference :${photo.referencePath}`
          )
        }
        const vote: IVote = {
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
          authId: user.authId,
          contestReference,
          userId: user.userId,
          username: user.username
        }
        batch.set(this.getVotesCollection(photo.referencePath).doc(), vote)
      }
    )
    // serverTimestampがあるため250
    await commitInfiniteBatch(this.firestore, batchOperations, 250)
  }
}
