import { firestore } from '../firebaseConstant'
import { defaultFunctions } from '../functionConstant'
import { logError } from '../utils/errorLogger'
import { CampaignController } from '../useCase/campaign/CampaignController'
import CampaignRepository from '../repository/campaignRepository'

export default defaultFunctions.pubsub
  .schedule('0 0 * * *') // cron設定：毎日AM0時に発動
  .timeZone('Asia/Tokyo')
  .onRun(async () => {
    await new CampaignController({
      campaignRepository: new CampaignRepository(firestore)
    })
      .onUpdateCampaignStatus()
      .catch((error) => {
        logError(error)
        throw error
      })
  })
