import * as FirestoreKey from '../../firestoreKeys'
import { defaultFunctions } from '../../functionConstant'
import { IUser } from '../../shared-camecon/interfaces/user'
import { Change } from 'firebase-functions'

export default defaultFunctions.firestore
  .document(`${FirestoreKey.Users}/{authId}`)
  .onUpdate(async (change, _context) => {
    await new UserPhotoUpdateController(change.after.ref.firestore).onUpdate(
      change
    )
  })

export class UserPhotoUpdateController {
  private firestore: FirebaseFirestore.Firestore

  constructor(firestore: FirebaseFirestore.Firestore) {
    this.firestore = firestore
  }

  async onUpdate(change: Change<FirebaseFirestore.DocumentSnapshot>) {
    const beforeUser = change.before.data() as IUser
    const afterUser = change.after.data() as IUser

    if (beforeUser.userId === afterUser.userId) {
      return
    }

    const userReference = change.after.ref

    const allBatchUpdates = await Promise.all([
      this.updatePhotosUserId(userReference.id, afterUser.userId),
      this.updatePhotosContestPublisher(userReference, afterUser.userId),
      this.updateUserContestsPublisher(userReference, afterUser.userId),
      this.updatePendingContestsPublisher(userReference, afterUser.userId)
    ])

    const batchOperations = allBatchUpdates.reduce((result, current) => {
      return result.concat(current)
    }, [])

    // batchは500件の処理までしか実行できない。もしそれ以上あった場合、エラーになるので、そうならないように500件ずつ実行する：
    while (batchOperations.length) {
      const batch = this.firestore.batch()
      batchOperations.splice(0, 500).forEach((operation) => operation(batch))
      await batch.commit()
    }
  }

  /**
   * ユーザーIDが更新された場合、そのユーザーが投稿した写真に保存されているuserIdを更新する
   */
  async updatePhotosUserId(
    userAuthId: string,
    newUserId: string
  ): Promise<BatchOperation[]> {
    const photos = await this.firestore
      .collectionGroup(FirestoreKey.Photos)
      .where('authId', '==', userAuthId)
      .get()

    return photos.docs.map((photo) => (batch: FirebaseFirestore.WriteBatch) => {
      batch.update(photo.ref, {
        userId: newUserId
      })
    })
  }

  /**
   * ユーザーIDが更新された場合、そのユーザーが作成したコンテストに入っている写真のContest情報を更新
   */
  async updatePhotosContestPublisher(
    userReference: FirestoreDocumentReference,
    newUserId: string
  ): Promise<BatchOperation[]> {
    const photos = await this.firestore
      .collectionGroup(FirestoreKey.Photos)
      .where('contest.contestPublisher.userReference', '==', userReference)
      .get()

    return photos.docs.map((photo) => (batch: FirebaseFirestore.WriteBatch) => {
      batch.update(photo.ref, {
        ['contest.contestPublisher.userId']: newUserId
      })
    })
  }

  /**
   * ユーザーIDが更新された場合、そのユーザーが作成したコンテストの投稿者情報を更新
   */
  async updateUserContestsPublisher(
    userReference: FirestoreDocumentReference,
    newUserId: string
  ): Promise<BatchOperation[]> {
    const userContests = await this.firestore
      .collectionGroup(FirestoreKey.UserContests)
      .where('publisher.userReference', '==', userReference)
      .get()

    return userContests.docs.map(
      (userContest) => (batch: FirebaseFirestore.WriteBatch) => {
        batch.update(userContest.ref, {
          ['publisher.userId']: newUserId
        })
      }
    )
  }

  /**
   * ユーザーIDが更新された場合、そのユーザーの承認まちのコンテストの投稿者情報を更新
   */
  async updatePendingContestsPublisher(
    userReference: FirestoreDocumentReference,
    newUserId: string
  ): Promise<BatchOperation[]> {
    const pendingContests = await this.firestore
      .collectionGroup(FirestoreKey.PendingContests)
      .where('publisher.userReference', '==', userReference)
      .get()

    return pendingContests.docs.map(
      (pendingContest) => (batch: FirebaseFirestore.WriteBatch) => {
        batch.update(pendingContest.ref, {
          ['publisher.userId']: newUserId
        })
      }
    )
  }
}

type BatchOperation = (batch: FirebaseFirestore.WriteBatch) => void
