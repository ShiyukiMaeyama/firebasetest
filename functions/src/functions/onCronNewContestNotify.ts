import { defaultFunctions } from '../functionConstant'
import { NewContestNotifyController } from '../useCase/contest/NewContestNotifyController'
import { logError } from '../utils/errorLogger'

// cron設定：毎日AM12時に発動
export default defaultFunctions.pubsub
  .schedule('0 12 * * *') // cron設定：毎日AM12時に発動
  .timeZone('Asia/Tokyo')
  .onRun(async () => {
    await new NewContestNotifyController()
      .sendNewContestsPushNotifications()
      .catch((error) => {
        logError(error)
        throw error
      })
  })
