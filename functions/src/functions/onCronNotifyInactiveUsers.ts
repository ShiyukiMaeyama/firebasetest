import { firestore } from '../firebaseConstant'
import { defaultFunctions } from '../functionConstant'
import { UserController } from '../useCase/user/UserController'
import { logError } from '../utils/errorLogger'

export default defaultFunctions.pubsub
  .schedule('0 10 * * *') // cron設定：毎日AM10時に発動
  .timeZone('Asia/Tokyo')
  .onRun(async () => {
    await new UserController(firestore).notifyInactiveUsers().catch((error) => {
      logError(error)
      throw error
    })
  })
