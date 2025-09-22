import { defaultFunctions } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import { logError } from '../utils/errorLogger'
import ConversationMessageController from '../useCase/conversations/ConversationMessageController'
import { ConversationRepository } from '../repository/conversationRepository'
import { UserRepository } from '../useCase/user/UserRepository'
import BusinessUserRepository from '../repository/businessUserRepository'
import { MessagingService } from '../useCase/notification/MessagingService'
import { NotificationRepository } from '../useCase/notification/NotificationRepository'
import { EmailService } from '../useCase/notification/EmailService'
import { auth } from '../firebaseConstant'

export default defaultFunctions.firestore
  .document(
    `${FirestoreKey.Conversations}/{conversationId}/${FirestoreKey.Messages}/{messageId}`
  )
  .onCreate(async (snapshot, _context) => {
    const firestore = snapshot.ref.firestore
    await new ConversationMessageController({
      snapshot,
      conversationRepository: new ConversationRepository(firestore),
      userRepository: new UserRepository(firestore),
      businessUserRepository: new BusinessUserRepository(firestore),
      notificationRepository: new NotificationRepository(firestore),
      messagingService: new MessagingService(),
      emailService: new EmailService(auth)
    })
      .onCreate()
      .catch((error) => {
        logError(error)
        throw error
      })
  })
