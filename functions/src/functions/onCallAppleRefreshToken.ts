import { defaultFunctions } from '../functionConstant'
import AuthController from '../useCase/auth/AuthController'
import { logError } from '../utils/errorLogger'

export default defaultFunctions.https.onCall(async (data, _context) => {
  try {
    return await new AuthController().onCallAppleRefreshToken(
      data.authorizationCode
    )
  } catch (error) {
    logError(error)
    throw error
  }
})
