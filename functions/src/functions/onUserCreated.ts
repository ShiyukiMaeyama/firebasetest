import { defaultFunctions } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import { logError } from '../utils/errorLogger'
import { UserController } from '../useCase/user/UserController'

export default defaultFunctions.firestore
  .document(`${FirestoreKey.Users}/{userId}`)
  .onCreate(async (snapshot, _context) => {
    await new UserController(snapshot.ref.firestore)
      .onUserCreated({ snapshot })
      .catch((error) => {
        logError(error)
        throw error
      })
  })
