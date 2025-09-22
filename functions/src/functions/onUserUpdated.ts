import { defaultFunctions } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import { logError } from '../utils/errorLogger'
import { UserController } from '../useCase/user/UserController'
import { firestore } from '../firebaseConstant'
import { IUser } from '../shared-camecon/interfaces/user'

export default defaultFunctions.firestore
  .document(`${FirestoreKey.Users}/{userId}`)
  .onUpdate(async (change, _context) => {
    const previousUser = change.before.data() as IUser
    const newUser = change.after.data() as IUser
    await new UserController(firestore)
      .onUpdated(previousUser, newUser)
      .catch((error) => {
        logError(error)
        throw error
      })
  })
