import { defaultFunctions } from '../functionConstant'
import ProductController from '../useCase/product/ProductController'
import { logError } from '../utils/errorLogger'

export default defaultFunctions.pubsub
  .schedule('0 0 * * *') // cron設定：毎日AM0時に発動
  .timeZone('Asia/Tokyo')
  .onRun(async () => {
    await new ProductController()
      .onCronUpdateProductWeeklyUsageCall()
      .catch((error) => {
        logError(error)
        throw error
      })
  })
