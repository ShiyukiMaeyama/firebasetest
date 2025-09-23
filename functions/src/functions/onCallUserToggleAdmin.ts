import { defaultFunctions } from '../functionConstant'
import AuthController from '../useCase/auth/AuthController'
import { logError } from '../utils/errorLogger'

export default defaultFunctions.https.onCall(async (data, context) => {
  try {
    const currentStatus = await new AuthController().toggleUserAdminStatus(
      data,
      context
    )
    return currentStatus
  } catch (error) {
    logError(error)
    throw error
  }
})
