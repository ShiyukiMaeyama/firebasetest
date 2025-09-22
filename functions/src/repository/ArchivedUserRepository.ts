import { IArchivedUserRepository } from '../useCase/user/IArchivedUserRepository'
import dayjs from 'dayjs'
import * as FirestoreKey from '../firestoreKeys'
import { FirebaseFirestore } from '@firebase/firestore-types'
import { IArchivedUser } from '../shared-camecon/interfaces/user'
import {
  archivedUserRetentionPeriodUnit,
  archivedUserRetentionPeriodValue
} from '../constants'
import { BatchOperation, commitInfiniteBatch } from '../utils/batchUtils'

export class ArchivedUserRepository implements IArchivedUserRepository {
  constructor(private firestore: FirebaseFirestore.Firestore) {}

  get archivedUsersCollection() {
    return this.firestore.collection(
      FirestoreKey.ArchivedUsers
    ) as FirebaseFirestore.CollectionReference<IArchivedUser>
  }

  async deleteExpired(): Promise<void> {
    const expirationDate = dayjs()
      .add(
        -1 * archivedUserRetentionPeriodValue,
        archivedUserRetentionPeriodUnit
      )
      .startOf('date')
      .toDate()

    const query = this.archivedUsersCollection.where(
      'deletedAt',
      '<',
      expirationDate
    )
    const { docs } = await query.get()
    const batchOperations: BatchOperation[] = docs.map(
      (doc) => (batch) => batch.delete(doc.ref)
    )

    await commitInfiniteBatch(this.firestore, batchOperations)
  }
}
