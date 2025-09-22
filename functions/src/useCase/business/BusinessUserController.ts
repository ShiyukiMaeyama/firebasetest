import { HttpsError } from 'firebase-functions/lib/providers/https'
import * as admin from 'firebase-admin'
import dayjs from 'dayjs'
import { didExecuted } from '../../firebaseConstant'
import BusinessUserRepository from '../../repository/businessUserRepository'
import BusinessContestRepository from '../../repository/businessContestRepository'
import { commitInfiniteBatch } from '../../utils/batchUtils'
import { ContestPublisher } from '../../shared-camecon/interfaces/contestPublisher'
import { IBusinessUser } from '../../shared-camecon/interfaces/user'

export default class BusinessUserController {
  private readonly firestore: FirebaseFirestore.Firestore
  private readonly executeTime: Date
  private readonly businessContestRepository: BusinessContestRepository
  private readonly businessUserRepository: BusinessUserRepository

  constructor(payload: {
    executeTimestamp: string
    ref: FirebaseFirestore.DocumentReference
  }) {
    this.businessContestRepository = new BusinessContestRepository(
      payload.ref.firestore
    )
    this.businessUserRepository = new BusinessUserRepository(
      payload.ref.firestore
    )
    this.firestore = payload.ref.firestore
    const executeTime = dayjs(payload.executeTimestamp).toDate()
    if (!executeTime) {
      throw new HttpsError('invalid-argument', 'no createTime')
    }
    this.executeTime = executeTime
  }

  async onUpdate(beforeData: IBusinessUser, afterData: IBusinessUser) {
    if (didExecuted(afterData.updatedAt, this.executeTime)) {
      throw new HttpsError('already-exists', 'already executed')
    }

    if (
      beforeData.userId === afterData.userId &&
      beforeData.username === afterData.username
    ) {
      // usernameまたはuserIdが変更されなかった場合は、何もしない
      return
    }

    const newPublisher: ContestPublisher = {
      userId: afterData.userId,
      username: afterData.username,
      userReference: this.businessUserRepository.getBusinessUsersDocument(
        afterData.authId
      )
    }

    const businessContestRefs =
      await this.businessContestRepository.getBusinessUserContestsReferences(
        newPublisher.userReference
      )

    const batchOperations = businessContestRefs.map(
      (businessContestRef) => (batch: FirebaseFirestore.WriteBatch) => {
        batch.update(businessContestRef, {
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          publisher: newPublisher
        })
      }
    )

    await commitInfiniteBatch(this.firestore, batchOperations)
  }
}
