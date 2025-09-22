import { defaultFunctions } from '../functionConstant'
import AuthController from '../useCase/auth/AuthController'
import { logError } from '../utils/errorLogger'

export default defaultFunctions.https.onCall(async (data, _context) => {
  try {
    const result = await new AuthController().onCall(data.token)
    return result
  } catch (error) {
    logError(error)
    throw error
  }
})
