import { defaultFunctions } from '../functionConstant'
import { PopularUserContestNotifyController } from '../useCase/contest/PopularUserContestNotifyController'
import { logError } from '../utils/errorLogger'

export default defaultFunctions.pubsub
  .schedule('0 12 * * 6') // cron設定：毎週の土曜日のAM12時に発動
  .timeZone('Asia/Tokyo')
  .onRun(async () => {
    await new PopularUserContestNotifyController()
      .sendNewContestsPushNotifications()
      .catch((error) => {
        logError(error)
        throw error
      })
  })
