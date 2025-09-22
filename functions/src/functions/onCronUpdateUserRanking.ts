import { firestore } from '../firebaseConstant'
import { asiaFunctionsXL } from '../functionConstant'
import { UserRankingController } from '../useCase/user-ranking/UserRankingController'
import { UserRepository } from '../useCase/user/UserRepository'
import { logError } from '../utils/errorLogger'

export default asiaFunctionsXL.pubsub
  .schedule('0 0 * * *') // cron設定：毎日AM0時に発動
  .timeZone('Asia/Tokyo')
  .onRun(async () => {
    try {
      await new UserRankingController({
        userRepository: new UserRepository(firestore)
      }).onUpdateUserRanking()
    } catch (error) {
      logError(error)
      throw error
    }
  })
