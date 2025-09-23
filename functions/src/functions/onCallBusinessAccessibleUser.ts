import { CallableContext } from 'firebase-functions/lib/providers/https'
import { auth, firestore } from '../firebaseConstant'
import { defaultFunctions } from '../functionConstant'
import { logError } from '../utils/errorLogger'
import { UserController } from '../useCase/user/UserController'
import { BusinessAccessibleUserController } from '../useCase/business/BusinessAccessibleUserController'

export default defaultFunctions.https.onCall(
  async (_data, context: CallableContext) => {
    return await new BusinessAccessibleUserController(
      firestore
    ).checkBusinessAccessibleUser(_data, context)
  }
)
