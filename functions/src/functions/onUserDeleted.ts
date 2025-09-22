import { defaultFunctions } from '../functionConstant'
import { logError } from '../utils/errorLogger'
import { UserRecord } from 'firebase-functions/lib/providers/auth'
import { EventContext } from 'firebase-functions'
import { UserController } from '../useCase/user/UserController'
import { firestore } from '../firebaseConstant'

export default defaultFunctions.auth
  .user()
  .onDelete(async (user: UserRecord, _context: EventContext) => {
    await new UserController(firestore)
      .onUserDeleted(user.uid)
      .catch((error) => {
        logError(error)
        throw error
      })
  })
