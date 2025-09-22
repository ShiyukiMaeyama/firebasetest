import { defaultFunctions } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import LikeController from '../useCase/like/LikeController'
import { logError } from '../utils/errorLogger'

export default defaultFunctions.firestore
  .document(
    `${FirestoreKey.Users}/{userId}/${FirestoreKey.UserContests}/{userContestDocumentId}/${FirestoreKey.Photos}/{photoDocumentId}/${FirestoreKey.Likes}/{likeDocumentId}`
  )
  .onCreate(async (snapshot, _context) => {
    await new LikeController({ snapshot }).onCreate().catch((error) => {
      logError(error)
      throw error
    })
  })
