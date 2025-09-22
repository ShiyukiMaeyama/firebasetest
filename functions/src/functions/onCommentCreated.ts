import { defaultFunctions } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import CommentController from '../useCase/comment/CommentController'
import { IComment } from '../shared-camecon/interfaces/comment'
import { MessagingService } from '../useCase/notification/MessagingService'
import { logError } from '../utils/errorLogger'

export default defaultFunctions.firestore
  .document(`${FirestoreKey.Comments}/{commentId}`)
  .onCreate(async (snapshot, _context) => {
    const commentData = snapshot.data() as IComment
    await new CommentController(snapshot.ref, new MessagingService())
      .onCreate(commentData)
      .catch((error) => {
        logError(error)
        throw error
      })
  })
