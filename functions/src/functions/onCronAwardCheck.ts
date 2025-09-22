import { defaultFunctions } from '../functionConstant'
import { AwardController } from '../useCase/award/AwardController'
import { logError } from '../utils/errorLogger'

export default defaultFunctions.pubsub
  .schedule('0 0 * * *') // cron設定：毎日AM0時に実行
  .timeZone('Asia/Tokyo')
  .onRun(async () => {
    await new AwardController().giveAwards().catch((error) => {
      logError(error)
      throw error
    })
  })
