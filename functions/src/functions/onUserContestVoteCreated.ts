import { defaultFunctions } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import VoteController from '../useCase/vote/VoteController'
import { MessagingService } from '../useCase/notification/MessagingService'
import { logError } from '../utils/errorLogger'

export default defaultFunctions.firestore
  .document(
    `${FirestoreKey.Users}/{userId}/${FirestoreKey.UserContests}/{userContestDocumentId}/${FirestoreKey.Photos}/{photoDocumentId}/${FirestoreKey.Votes}/{voteDocumentId}`
  )
  .onCreate(async (snapshot, _context) => {
    await new VoteController(
      snapshot.ref.firestore,
      snapshot,
      new MessagingService()
    )
      .onCreate()
      .catch((error) => {
        logError(error)
        throw error
      })
  })
