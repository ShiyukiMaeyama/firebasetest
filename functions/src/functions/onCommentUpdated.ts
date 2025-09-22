import { defaultFunctions } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import CommentController from '../useCase/comment/CommentController'
import { IComment } from '../shared-camecon/interfaces/comment'
import { logError } from '../utils/errorLogger'

export default defaultFunctions.firestore
  .document(`${FirestoreKey.Comments}/{commentId}`)
  .onUpdate(async (change, _context) => {
    const beforeComment = change.before.data() as IComment
    const afterComment = change.after.data() as IComment
    await new CommentController(change.after.ref)
      .onUpdate(beforeComment, afterComment)
      .catch((error) => {
        logError(error)
        throw error
      })
  })
