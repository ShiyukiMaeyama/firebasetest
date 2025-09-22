import { CallableContext } from 'firebase-functions/lib/providers/https'
import { auth, firestore } from '../firebaseConstant'
import { defaultFunctions } from '../functionConstant'
import { SignupRequestParams } from '../models/signupRequestParams'
import { SignupController } from '../useCase/signup/SignupController'
import { logError } from '../utils/errorLogger'

export default defaultFunctions.https.onCall(
  async (data: SignupRequestParams, context: CallableContext) => {
    await new SignupController(firestore, auth)
      .signupBusinessUser(context, data)
      .catch((error) => {
        logError(error)
        throw error
      })
  }
)
