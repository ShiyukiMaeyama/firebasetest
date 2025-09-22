import { firestore } from '../firebaseConstant'
import { defaultFunctions } from '../functionConstant'
import { ContestStatsController } from '../useCase/contest/ContestStatsController'
import { logError } from '../utils/errorLogger'

export default defaultFunctions.pubsub
  .schedule('0 0 * * *') // cron設定：毎日AM0時に発動
  .timeZone('Asia/Tokyo')
  .onRun(async () => {
    await new ContestStatsController(firestore)
      .updateContestStats()
      .catch((error) => {
        logError(error)
        throw error
      })
  })
