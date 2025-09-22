import * as admin from 'firebase-admin'
import * as FirestoreKey from '../firestoreKeys'
import { IUser } from '../shared-camecon/interfaces/user'

export interface IContestParticipantSummaryRepository {
  addParticipant(user: IUser): Promise<void>
}

export class ContestParticipantSummaryRepository
  implements IContestParticipantSummaryRepository
{
  private readonly contestReference: FirestoreDocumentReference
  private readonly firestore: FirebaseFirestore.Firestore

  constructor({
    contestReference
  }: {
    contestReference: FirestoreDocumentReference | null
  }) {
    if (!contestReference) {
      throw Error('ContestReference not provided')
    }
    this.contestReference = contestReference
    this.firestore = contestReference.firestore
  }

  private getCollectionReference(): FirebaseFirestore.CollectionReference {
    return this.contestReference.collection(
      FirestoreKey.ContestParticipantsSummaries
    )
  }

  private getDocumentReference(): FirebaseFirestore.DocumentReference {
    return this.getCollectionReference().doc(this.contestReference.id)
  }

  async addParticipant(user: IUser): Promise<void> {
    return this.firestore.runTransaction(async (transaction) => {
      const summaryDocRef = this.getDocumentReference()
      const summaryDocSnapshot = await transaction.get(summaryDocRef)
      const userPersonalInfo = user.userPersonalInfo
      if (summaryDocSnapshot.exists) {
        const genderUpdateFields = userPersonalInfo?.gender
          ? {
              [`genderCountMap.${userPersonalInfo.gender.toString()}`]:
                admin.firestore.FieldValue.increment(1)
            }
          : undefined

        const prefectureUpdateFields = userPersonalInfo?.prefecture
          ? {
              [`prefectureCountMap.${userPersonalInfo.prefecture.toString()}`]:
                admin.firestore.FieldValue.increment(1)
            }
          : undefined

        const birthYearUpdateFields = userPersonalInfo?.birthYear
          ? {
              [`birthYearCountMap.${userPersonalInfo.birthYear.toString()}`]:
                admin.firestore.FieldValue.increment(1)
            }
          : undefined

        transaction.update(summaryDocRef, {
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          participantCount: admin.firestore.FieldValue.increment(1),
          ...genderUpdateFields,
          ...prefectureUpdateFields,
          ...birthYearUpdateFields
        })
        return
      }

      await transaction.set(summaryDocRef, {
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        participantCount: 1,
        genderCountMap: {
          ...(userPersonalInfo?.gender && {
            [userPersonalInfo.gender.toString()]: 1
          })
        },
        prefectureCountMap: {
          ...(userPersonalInfo?.prefecture && {
            [userPersonalInfo.prefecture.toString()]: 1
          })
        },
        birthYearCountMap: {
          ...(userPersonalInfo?.birthYear && {
            [userPersonalInfo.birthYear.toString()]: 1
          })
        }
      })
    })
  }
}
