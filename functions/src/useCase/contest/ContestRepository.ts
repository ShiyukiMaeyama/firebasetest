import * as FirestoreKey from '../../firestoreKeys'
import admin from 'firebase-admin'
import { DefaultContestRules } from '../../utils/ContestUtils'
import {
  IBusinessContest,
  IContest,
  IPendingContest,
  IUserContest
} from '../../shared-camecon/interfaces/contest'
import { dayjs } from '../../utils/dayjs'

export class ContestRepository {
  private firestore: FirebaseFirestore.Firestore
  private contestsCollection: FirebaseFirestore.CollectionReference

  constructor(
    firestore: FirebaseFirestore.Firestore,
    isBusiness: boolean = false
  ) {
    this.firestore = firestore
    const path = isBusiness
      ? FirestoreKey.BusinessContests
      : FirestoreKey.Contests
    this.contestsCollection = firestore.collection(path)
  }

  async fetchAllContests(): Promise<IContest[]> {
    const snapshot = await this.contestsCollection.get()
    return snapshot.docs.map((doc) => doc.data() as IContest)
  }

  async getContest<T extends IContest | IBusinessContest>(
    contestId: string
  ): Promise<T | null> {
    const document = await this.contestReference(contestId).get()
    if (!document.exists) {
      return null
    }
    return document.data() as T
  }

  async fetchContestsStartingToday(): Promise<IContest[]> {
    const now = dayjs().tz()
    const snapshot = await this.contestsCollection
      .orderBy('startDate', 'asc')
      .startAt(now.startOf('day').toDate())
      .endBefore(now.endOf('day').toDate())
      .get()

    return snapshot.docs.map((doc) => doc.data() as IContest)
  }

  // 終了日が {date} の後のコンテストを取得
  async fetchContestsFinishingAfter(
    date: Date
  ): Promise<FirestoreDocumentSnapshot[]> {
    const snapshot = await this.contestsCollection
      .where('endDate', '>', date)
      .get()
    return snapshot.docs
  }

  contestReference(contestId: string): FirebaseFirestore.DocumentReference {
    return this.contestsCollection.doc(contestId)
  }

  createUserContest(
    batch: FirebaseFirestore.WriteBatch,
    pendingContest: IPendingContest
  ): FirebaseFirestore.DocumentReference {
    const userContestDocument = pendingContest.publisher.userReference
      .collection(FirestoreKey.UserContests)
      .doc(pendingContest.contestId)
    const userContest: IUserContest = {
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      contestDetail: pendingContest.contestDetail,
      contestId: userContestDocument.id,
      contestTitle: pendingContest.contestTitle,
      startDate: pendingContest.startDate,
      endDate: pendingContest.endDate,
      contestImageInfo: pendingContest.contestImageInfo,
      publisher: pendingContest.publisher,
      entryRule: DefaultContestRules.entryRule,
      cameraRule: DefaultContestRules.cameraRule,
      contestRule: DefaultContestRules.contestRule,
      examination: DefaultContestRules.examination,
      awardDescription: DefaultContestRules.awardDescription
    }
    batch.set(userContestDocument, userContest)
    return userContestDocument
  }

  deletePendingContest(
    batch: FirebaseFirestore.WriteBatch,
    pendingContestReference: FirebaseFirestore.DocumentReference
  ) {
    batch.delete(pendingContestReference)
  }
}
