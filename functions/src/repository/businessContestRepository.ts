import dayjs from 'dayjs'
import { toDateFromTimestamp } from '../firebaseConstant'
import * as FirestoreKey from '../firestoreKeys'
import { IBusinessContest } from '../shared-camecon/interfaces/contest'

export default class BusinessContestRepository {
  private readonly collection: FirebaseFirestore.CollectionReference

  constructor(firestore: FirebaseFirestore.Firestore) {
    this.collection = firestore.collection(FirestoreKey.BusinessContests)
  }

  async getBusinessUserContestsReferences(
    userReference: FirestoreDocumentReference
  ): Promise<FirestoreDocumentReference[]> {
    const snapshot = await this.collection
      .where('publisher.userReference', '==', userReference)
      .get()

    return snapshot.docs.map((doc) => doc.ref)
  }

  async fetchContestsStartingToday(): Promise<IBusinessContest[]> {
    const now = dayjs().tz()
    const snapshot = await this.collection
      .where('contestStatus', '==', 'published')
      .orderBy('startDate', 'asc')
      .startAt(now.startOf('day').toDate())
      .endBefore(now.endOf('day').toDate())
      .get()

    return snapshot.docs.map((doc) => doc.data() as IBusinessContest)
  }

  // 終了日が {date} の後のコンテストを取得
  async fetchContestsFinishingAfter(
    date: Date
  ): Promise<FirestoreDocumentSnapshot[]> {
    const snapshot = await this.collection
      .where('contestStatus', '==', 'published')
      .where('endDate', '>', date)
      .get()
    return snapshot.docs
  }

  async fetchContestById(contestId: string): Promise<IBusinessContest> {
    const snapshot = await this.collection.doc(contestId).get()
    return snapshot.data() as IBusinessContest
  }
}
