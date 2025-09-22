import { firestore } from '../firebaseConstant'
import { usCentralFunctionsXXL } from '../functionConstant'
import InformationWebhookRequestController from '../useCase/news/InformationWebhookRequestController'
import { MessagingService } from '../useCase/notification/MessagingService'
import { NotificationRepository } from '../useCase/notification/NotificationRepository'
import { UserRepository } from '../useCase/user/UserRepository'
import { logError } from '../utils/errorLogger'

export default usCentralFunctionsXXL.https.onRequest(
  async (request, response) => {
    await new InformationWebhookRequestController({
      messagingService: new MessagingService(),
      notificationRepository: new NotificationRepository(firestore),
      userRepository: new UserRepository(firestore)
    })
      .onRequest(request, response)
      .catch((error) => {
        logError(error)
        throw error
      })
      .finally(() => {
        response.end()
      })
  }
)
