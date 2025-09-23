import { defaultFunctions } from '../functionConstant'
import AuthController from '../useCase/auth/AuthController'
import { logError } from '../utils/errorLogger'

export default defaultFunctions.https.onCall(async (_data, context) => {
  try {
    const users = await new AuthController().fetchRegisteredUsersInfo(
      _data,
      context
    )
    return { users }
  } catch (error) {
    logError(error)
    throw error
  }
})
