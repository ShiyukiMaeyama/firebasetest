import { defaultFunctions } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import { auth, firebaseConfigJson } from '../firebaseConstant'
import PendingContestController from '../useCase/contest/PendingContestController'
import { IPendingContest } from '../shared-camecon/interfaces/contest'
import { MessagingService } from '../useCase/notification/MessagingService'
import { logError } from '../utils/errorLogger'

export default defaultFunctions.firestore
  .document(
    `${FirestoreKey.Users}/{userDocumentId}/${FirestoreKey.PendingContests}/{pendingContestDocumentId}`
  )
  .onUpdate(async (change, _context) => {
    const beforePendingContest = change.before.data() as IPendingContest
    const afterPendingContest = change.after.data() as IPendingContest
    await new PendingContestController(
      change.after.ref,
      auth,
      firebaseConfigJson.projectId,
      new MessagingService()
    )
      .onUpdate(beforePendingContest, afterPendingContest)
      .catch((error) => {
        logError(error)
        throw error
      })
  })
