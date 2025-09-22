import { defaultFunctions } from '../functionConstant'
import { UserController } from '../useCase/user/UserController'
import { firestore } from '../firebaseConstant'
import { HttpsError } from 'firebase-functions/lib/providers/https'
import { logError } from '../utils/errorLogger'

export default defaultFunctions.https.onCall(async (_data, context) => {
  if (!context.auth) {
    return new HttpsError('permission-denied', 'login required')
  }

  try {
    const lastLoginFormattedDate = await new UserController(
      firestore
    ).onLoginBonusFunctionTriggered(context.auth.uid)
    return lastLoginFormattedDate
  } catch (error) {
    logError(error)
    throw error
  }
})
