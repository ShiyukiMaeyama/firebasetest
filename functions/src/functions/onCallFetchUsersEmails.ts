import { defaultFunctions } from '../functionConstant'
import AuthController from '../useCase/auth/AuthController'
import { logError } from '../utils/errorLogger'

export default defaultFunctions.https.onCall(async (_data, context) => {
  try {
    const emails = await new AuthController().fetchRegisteredUsersEmails(
      context
    )
    return { emails }
  } catch (error) {
    logError(error)
    throw error
  }
})
