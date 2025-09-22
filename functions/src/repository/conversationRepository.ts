import * as FirestoreKey from '../firestoreKeys'
import admin from 'firebase-admin'
import { IMessage } from '../shared-camecon/interfaces/message'

export class ConversationRepository {
  private readonly collectionReference: FirebaseFirestore.CollectionReference

  constructor(readonly firestore: FirebaseFirestore.Firestore) {
    this.collectionReference = firestore.collection(FirestoreKey.Conversations)
  }

  updateConversationInBatch({
    batch,
    conversationId,
    messageId,
    message
  }: {
    batch: FirebaseFirestore.WriteBatch
    conversationId: string
    messageId: string
    message: IMessage
  }): void {
    const [fromUserAuthId] = conversationId.split('-')
    const unreadMessageField =
      message.senderAuthId === fromUserAuthId
        ? 'toUserUnreadMessageIds'
        : 'fromUserUnreadMessageIds'
    batch.update(this.collectionReference.doc(conversationId), {
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      lastMessage: message.text,
      [unreadMessageField]: admin.firestore.FieldValue.arrayUnion(messageId)
    })
  }
}
