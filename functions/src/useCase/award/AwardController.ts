import { firestore } from '../../firebaseConstant'
import { UserContestRepository } from '../contest/UserContestRepository'
import { Award } from '../../shared-camecon/types/award'

export class AwardController {
  /**
   * 前日と今日に間に終了したコンテストで入賞した写真にawardを配るメソッド
   */
  async giveAwards() {
    const contestRepository = new UserContestRepository(firestore)
    const endedContests = await contestRepository.getYesterdayEndedContests()
    if (!endedContests.length) {
      console.warn('no contests ended this day, so no award to give')
      return
    }
    for (const endedContest of endedContests) {
      await this.giveAwardForContest(contestRepository, endedContest.ref)
    }
  }

  private async giveAwardForContest(
    contestRepository: UserContestRepository,
    contestReference: FirestoreDocumentReference
  ) {
    const batch = firestore.batch()
    // 取得されるUserContestの写真は投票数が高い順になってる
    const contestPhotos = await contestRepository.getUserContestPhotosWithVotes(
      contestReference
    )
    const awards: Award[] = ['gold', 'silver', 'bronze']
    let awardIndex = 0
    for (let i = 0; i < contestPhotos.length; i++) {
      const photo = contestPhotos[i]

      // 最初の写真は必ず gold
      if (i === 0) {
        batch.set(photo.ref, { award: awards[awardIndex] }, { merge: true })
        continue
      }
      const previousPhoto = contestPhotos[i - 1]
      // 前の写真と同じ投票数なら、同じ award をあげる
      if (previousPhoto.data.voteCount === photo.data.voteCount) {
        batch.set(photo.ref, { award: awards[awardIndex] }, { merge: true })
        continue
      }
      // 前の写真と投票数が違うので、それ以降の写真は次のawardに切り替わる
      awardIndex++

      // 最後のawardを全部あげた場合、breakする
      if (awardIndex >= awards.length) {
        break
      }

      // 新しい award をあげる
      batch.set(photo.ref, { award: awards[awardIndex] }, { merge: true })
    }
    await batch.commit()
  }
}
