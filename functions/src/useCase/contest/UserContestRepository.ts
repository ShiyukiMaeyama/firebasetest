import * as FirestoreKey from '../../firestoreKeys'
import UserContest from '../../models/userContest'
import { IPhoto } from '../../shared-camecon/interfaces/photo'
import { IUserContest } from '../../shared-camecon/interfaces/contest'
import { dayjs } from '../../utils/dayjs'

export class UserContestRepository {
  private contestsCollection: FirebaseFirestore.Query

  constructor(firestore: FirebaseFirestore.Firestore) {
    this.contestsCollection = firestore.collectionGroup(
      FirestoreKey.UserContests
    )
  }

  async fetchAllContests(): Promise<IUserContest[]> {
    const snapshot = await this.contestsCollection.get()
    return snapshot.docs.map((doc) => doc.data() as IUserContest)
  }

  async getContest(contestId: string): Promise<UserContest | null> {
    const document = await this.contestsCollection
      .where('contestId', '==', contestId)
      .limit(1)
      .get()
    return document.empty
      ? null
      : UserContest.fromDocumentSnapshot(document.docs[0])
  }

  async getYesterdayEndedContests(): Promise<
    { ref: FirestoreDocumentReference; contest: IUserContest }[]
  > {
    const now = dayjs().tz()
    const yesterday = now.subtract(1, 'day')

    const snapshot = await this.contestsCollection
      .where('endDate', '>=', yesterday.startOf('day').toDate())
      .where('endDate', '<=', yesterday.endOf('day').toDate())
      .get()

    return snapshot.docs.map((doc) => {
      return {
        ref: doc.ref,
        contest: doc.data() as IUserContest
      }
    })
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

  async getContestsPhotosByReference(
    contestReference: FirestoreDocumentReference
  ): Promise<IPhoto[]> {
    const snapshot = await contestReference.collection('photos').get()
    return snapshot.docs.map((doc) => doc.data() as IPhoto)
  }

  async getUserContestPhotosWithVotes(
    contestReference: FirestoreDocumentReference
  ): Promise<{ ref: FirestoreDocumentReference; data: IPhoto }[]> {
    const snapshot = await contestReference
      .collection('photos')
      .where('voteCount', '>', 0)
      .orderBy('voteCount', 'desc')
      .get()

    return snapshot.docs.map((doc) => {
      return {
        ref: doc.ref,
        data: doc.data() as IPhoto
      }
    })
  }

  async fetchPopularUserContests({
    limit
  }: {
    limit: number
  }): Promise<UserContest[]> {
    const now = new Date()
    const snapshot = await this.contestsCollection
      .orderBy('postedPhotosCount', 'desc')
      .orderBy('startDate', 'desc')
      .startAt(Number.MAX_SAFE_INTEGER, now)
      .limit(limit)
      .get()

    return snapshot.docs
      .map((doc) => UserContest.fromDocumentSnapshot(doc))
      .filter((contest) => contest.endDate > now)
  }
}
