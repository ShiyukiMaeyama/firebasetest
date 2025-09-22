import { HttpsError } from 'firebase-functions/lib/providers/https'
import { IMessage } from '../../shared-camecon/interfaces/message'
import { ConversationRepository } from '../../repository/conversationRepository'
import { UserRepository } from '../user/UserRepository'
import BusinessUserRepository from '../../repository/businessUserRepository'
import { NotificationRepository } from '../notification/NotificationRepository'
import { MessagingService } from '../notification/MessagingService'
import IEmailService from '../notification/EmailService'

export default class ConversationMessageController {
  private readonly firestore: FirebaseFirestore.Firestore
  private readonly messageData: IMessage
  private readonly userRepository: UserRepository
  private readonly businessUserRepository: BusinessUserRepository
  private readonly notificationRepository: NotificationRepository
  private readonly messagingService: MessagingService
  private readonly conversationRepository: ConversationRepository
  private readonly emailService: IEmailService
  private readonly messageReference: FirebaseFirestore.DocumentReference
  private readonly conversationReference: FirebaseFirestore.DocumentReference

  constructor({
    snapshot,
    conversationRepository,
    userRepository,
    businessUserRepository,
    notificationRepository,
    messagingService,
    emailService
  }: {
    snapshot: FirestoreDocumentSnapshot
    conversationRepository: ConversationRepository
    userRepository: UserRepository
    businessUserRepository: BusinessUserRepository
    notificationRepository: NotificationRepository
    messagingService: MessagingService
    emailService: IEmailService
  }) {
    this.firestore = snapshot.ref.firestore
    this.conversationRepository = conversationRepository
    this.userRepository = userRepository
    this.businessUserRepository = businessUserRepository
    this.messagingService = messagingService
    this.notificationRepository = notificationRepository
    this.messageReference = snapshot.ref
    this.emailService = emailService
    this.messageData = snapshot.data() as IMessage

    const conversationReference = snapshot.ref.parent.parent
    if (!conversationReference) {
      throw new HttpsError('internal', 'conversation not found')
    }
    this.conversationReference = conversationReference
  }

  async onCreate(): Promise<void> {
    const [fromUserAuthId, toUserAuthId] =
      this.conversationReference.id.split('-')

    const batch = this.firestore.batch()
    const isSenderBusinessUser =
      fromUserAuthId === this.messageData.senderAuthId

    const fromUser = await this.businessUserRepository.getBusinessUserByAuthId(
      fromUserAuthId
    )

    if (!fromUser) {
      throw new HttpsError('internal', 'business user not found')
    }

    this.conversationRepository.updateConversationInBatch({
      batch,
      conversationId: this.conversationReference.id,
      messageId: this.messageReference.id,
      message: this.messageData
    })

    if (this.messageData.senderAuthId === fromUserAuthId) {
      this.userRepository.addUnreadMessageIdInBatch({
        batch,
        authId: toUserAuthId,
        unreadMessageId: this.messageReference.id
      })
    } else {
      this.businessUserRepository.addUnreadMessageIdInBatch({
        batch,
        authId: fromUserAuthId,
        unreadMessageId: this.messageReference.id
      })
    }

    // 一般ユーザーにしか通知を送らない
    if (isSenderBusinessUser) {
      this.notificationRepository.createConversationMessageNotificationInBatch({
        batch,
        authId: toUserAuthId,
        conversationMessage: this.messageData,
        fromUser: {
          reference: this.businessUserRepository.getBusinessUsersDocument(
            fromUser.authId
          ),
          username: fromUser.username,
          userId: fromUser.userId
        }
      })
    }

    await batch.commit()

    // 一般ユーザーにしかプッシュ通知を送らない
    if (!isSenderBusinessUser) {
      return
    }

    // プッシュ通知を送信
    await this.messagingService.sendConversationMessageReceived({
      fromUser,
      toUserAuthId
    })

    // メールを送信
    await this.emailService.sendMessageReceivedEmail({
      authId: toUserAuthId,
      senderAuthId: fromUserAuthId,
      senderUsername: fromUser.username
    })
  }
}
