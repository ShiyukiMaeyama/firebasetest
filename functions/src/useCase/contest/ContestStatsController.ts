import { dayjs } from '../../utils/dayjs'
import { toDateFromTimestamp } from '../../firebaseConstant'
import BusinessContestRepository from '../../repository/businessContestRepository'
import { ContestStatsRepository } from '../../repository/contestStatsRepository'
import { IContest } from '../../shared-camecon/interfaces/contest'
import { commitInfiniteBatch } from '../../utils/batchUtils'
import { ContestRepository } from './ContestRepository'
import { UserContestRepository } from './UserContestRepository'

export class ContestStatsController {
  private readonly firestore: FirebaseFirestore.Firestore
  private readonly contestRepository: ContestRepository
  private readonly businessContestRepository: BusinessContestRepository
  private readonly userContestRepository: UserContestRepository
  private readonly contestStatsRepository: ContestStatsRepository

  constructor(firestore: FirebaseFirestore.Firestore) {
    this.firestore = firestore
    this.contestRepository = new ContestRepository(firestore)
    this.businessContestRepository = new BusinessContestRepository(firestore)
    this.userContestRepository = new UserContestRepository(firestore)
    this.contestStatsRepository = new ContestStatsRepository(firestore)
  }

  /**
   * 前日のコンテストの数値を保存
   */
  async updateContestStats() {
    const yesterdayDate = dayjs()
      .tz()
      .subtract(1, 'day')
      .startOf('day')
      .toDate()

    const [
      officialContestSnapshots,
      businessContestSnapshots,
      userContestSnapshots
    ] = await Promise.all([
      this.contestRepository.fetchContestsFinishingAfter(yesterdayDate),
      this.businessContestRepository.fetchContestsFinishingAfter(yesterdayDate),
      this.userContestRepository.fetchContestsFinishingAfter(yesterdayDate)
    ])

    // startDateとendDateを同時にQueryできないのでclientサイドでfilterかける
    const allContestSnapshots = [
      ...officialContestSnapshots,
      ...businessContestSnapshots,
      ...userContestSnapshots
    ].filter((doc) => {
      const contestData = doc.data() as IContest
      const startDate = toDateFromTimestamp(contestData.startDate)
      return dayjs(startDate).tz().isSameOrBefore(yesterdayDate)
    })

    const batchOperations = await Promise.all(
      allContestSnapshots.map(async (snapshot) => {
        const lastStats =
          await this.contestStatsRepository.fetchLastContestStats(snapshot.ref)
        return this.contestStatsRepository.contestStatsBatchOperation({
          contestReference: snapshot.ref,
          contest: snapshot.data() as IContest,
          lastStats,
          statsDate: yesterdayDate
        })
      })
    )

    await commitInfiniteBatch(this.firestore, batchOperations, 150)
  }
}
