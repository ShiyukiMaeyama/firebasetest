import { IComment } from '../../shared-camecon/interfaces/comment'
import * as FirestoreKey from '../../firestoreKeys'
import { commitInfiniteBatch } from '../../utils/batchUtils'

export class CommentRepository {
  private firestore: FirebaseFirestore.Firestore
  private commentCollection: FirebaseFirestore.CollectionReference

  constructor(firestore: FirebaseFirestore.Firestore) {
    this.firestore = firestore
    this.commentCollection = firestore.collection(FirestoreKey.Comments)
  }

  async getPhotoComments(
    photoDocumentReference: FirebaseFirestore.DocumentReference
  ): Promise<IComment[]> {
    const snapshot = await this.commentCollection
      .where('photoReference', '==', photoDocumentReference)
      .get()
    const comments = snapshot.docs.map((doc) => doc.data() as IComment)
    return comments
  }

  async removeUserComments(
    userReference: FirebaseFirestore.DocumentReference
  ): Promise<void> {
    const userCommentSnapshot = await this.commentCollection
      .where('userReference', '==', userReference)
      .get()
    const batchOperations = userCommentSnapshot.docs.map(
      (commentDocument) => (batch: FirebaseFirestore.WriteBatch) => {
        batch.delete(commentDocument.ref)
      }
    )
    await commitInfiniteBatch(this.firestore, batchOperations)
  }
}
