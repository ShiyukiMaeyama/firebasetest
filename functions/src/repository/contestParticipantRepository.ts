import * as admin from 'firebase-admin'
import * as FirestoreKey from '../firestoreKeys'
import { IContestParticipant } from '../shared-camecon/interfaces/contestParticipant'
import { Award } from '../shared-camecon/types/award'
import { IUserPreview } from '../shared-camecon/interfaces/userPreview'
import { IUser } from '../shared-camecon/interfaces/user'
import { FirebaseFirestore } from '@firebase/firestore-types'
import { commitInfiniteBatch } from '../utils/batchUtils'

export interface IContestParticipantRepository {
  addContestParticipant(userPreview: IUserPreview): Promise<void>
  addContestParticipantAward(authId: string, award: Award): Promise<void>
  updateContestParticipantFields(user: IUser): Promise<void>
}

export class ContestParticipantRepository
  implements IContestParticipantRepository
{
  private readonly contestReference: FirestoreDocumentReference | null

  constructor(
    private readonly firestore: FirebaseFirestore.Firestore,
    {
      contestReference
    }: { contestReference: FirestoreDocumentReference | null }
  ) {
    this.contestReference = contestReference
  }

  private getCollectionReference(): FirebaseFirestore.CollectionReference {
    if (!this.contestReference) {
      throw Error('ContestReference not provided')
    }
    return this.contestReference.collection(FirestoreKey.ContestParticipants)
  }

  private getDocumentReference(
    authId: string
  ): FirebaseFirestore.DocumentReference {
    return this.getCollectionReference().doc(authId)
  }

  async addContestParticipant(userPreview: IUserPreview): Promise<void> {
    return this.firestore.runTransaction(async (transaction) => {
      const participantReference = this.getDocumentReference(userPreview.authId)
      const participantSnapshot = await transaction.get(participantReference)
      if (participantSnapshot.exists) {
        return
      }
      const contestParticipant: IContestParticipant = {
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        user: userPreview,
        award: null
      }
      transaction.set(participantReference, contestParticipant)
    })
  }

  async addContestParticipantAward(
    authId: string,
    award: Award
  ): Promise<void> {
    await this.firestore.runTransaction(async (transaction) => {
      const currentContestParticipant = await transaction.get(
        this.getDocumentReference(authId)
      )
      if (currentContestParticipant.exists) {
        transaction.update(this.getDocumentReference(authId), {
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          award
        })
        return
      }
      const userSnapshot = await transaction.get(
        this.firestore.doc(`${FirestoreKey.Users}/${authId}`)
      )
      const { userId, userImageInfo, username } = userSnapshot.data() as IUser
      const contestParticipant: IContestParticipant = {
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        user: {
          authId,
          userId,
          username,
          imageInfo: userImageInfo || null
        },
        award
      }
      transaction.set(this.getDocumentReference(authId), contestParticipant)
    })
  }

  async updateContestParticipantFields(user: IUser): Promise<void> {
    const snapshot = await this.firestore
      .collectionGroup(FirestoreKey.ContestParticipants)
      .where('user.authId', '==', user.authId)
      .get()

    if (snapshot.empty) {
      return
    }

    const newUserPreview: IUserPreview = {
      authId: user.authId,
      userId: user.userId,
      username: user.username,
      imageInfo: user.userImageInfo || null
    }

    const batchOperations = snapshot.docs.map((doc) => {
      return (batch: FirebaseFirestore.WriteBatch) => {
        batch.update(doc.ref, {
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          user: newUserPreview
        })
      }
    })

    await commitInfiniteBatch(this.firestore, batchOperations, 250)
  }
}
