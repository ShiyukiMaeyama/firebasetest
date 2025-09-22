import { defaultFunctions } from '../functionConstant'
import { UserProductPhotosNotifyController } from '../useCase/user/UserProductPhotosNotifyController'
import { logError } from '../utils/errorLogger'

export default defaultFunctions.pubsub
  .schedule('0 12 1 * *') // cron設定：毎月の一日のAM12時に発動
  .timeZone('Asia/Tokyo')
  .onRun(async () => {
    await new UserProductPhotosNotifyController()
      .sendUserProductPushNotifications()
      .catch((error) => {
        logError(error)
        throw error
      })
  })
