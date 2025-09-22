import { IContestStats } from '../shared-camecon/interfaces/contestStats'
import { ContestStats } from '../firestoreKeys'
import * as admin from 'firebase-admin'
import { BatchOperation } from '../utils/batchUtils'
import { IContest } from '../shared-camecon/interfaces/contest'
import { dayjs } from '../utils/dayjs'

export class ContestStatsRepository {
  private readonly firestore: FirebaseFirestore.Firestore

  constructor(firestore: FirebaseFirestore.Firestore) {
    this.firestore = firestore
  }

  async fetchLastContestStats(
    contestReference: FirestoreDocumentReference
  ): Promise<IContestStats | null> {
    const snapshot = await contestReference
      .collection(ContestStats)
      .orderBy('createdAt', 'desc')
      .limit(1)
      .get()
    return snapshot.empty ? null : (snapshot.docs[0].data() as IContestStats)
  }

  contestStatsBatchOperation({
    contestReference,
    contest,
    statsDate,
    lastStats
  }: {
    contestReference: FirestoreDocumentReference
    contest: IContest
    statsDate: Date
    lastStats: IContestStats | null
  }): BatchOperation {
    const formattedStatsDate = dayjs(statsDate).tz().format('YYYY-MM-DD')
    const contestStatsDoc = contestReference
      .collection(ContestStats)
      .doc(formattedStatsDate)
    const totalVoteCount = contest.totalVotesCount || 0
    const totalPostCount = contest.postedPhotosCount || 0
    const contestStatsData: IContestStats = {
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      statsDate,
      voteCount: lastStats
        ? totalVoteCount - lastStats.totalVoteCount
        : totalVoteCount,
      postCount: lastStats
        ? totalPostCount - lastStats.totalPostCount
        : totalPostCount,
      totalVoteCount,
      totalPostCount
    }
    return (batch: FirebaseFirestore.WriteBatch) =>
      batch.set(contestStatsDoc, contestStatsData)
  }
}
