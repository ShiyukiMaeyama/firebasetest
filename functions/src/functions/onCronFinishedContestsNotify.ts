import { defaultFunctions } from '../functionConstant'
import { FinishedContestNotifyController } from '../useCase/contest/FinishedContestNotifyController'
import { logError } from '../utils/errorLogger'
import { auth, firestore } from '../firebaseConstant'
import { UserContestRepository } from '../useCase/contest/UserContestRepository'
import { MessagingService } from '../useCase/notification/MessagingService'
import { EmailService } from '../useCase/notification/EmailService'
import { NotificationRepository } from '../useCase/notification/NotificationRepository'

// cron設定：毎日AM12時に発動
export default defaultFunctions.pubsub
  .schedule('0 12 * * *') // cron設定：毎日AM12時に発動
  .timeZone('Asia/Tokyo')
  .onRun(async () => {
    await new FinishedContestNotifyController({
      userContestRepository: new UserContestRepository(firestore),
      messagingService: new MessagingService(),
      emailService: new EmailService(auth),
      notificationRepository: new NotificationRepository(firestore)
    })
      .sendFinishedContestsPushNotifications()
      .catch((error) => {
        logError(error)
        throw error
      })
  })
