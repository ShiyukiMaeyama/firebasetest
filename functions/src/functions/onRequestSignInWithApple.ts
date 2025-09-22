import { usCentralFunctions } from '../functionConstant'
import AuthController from '../useCase/auth/AuthController'
import * as functions from 'firebase-functions'
import { FirebaseConfig } from '../@types/firebaseConfig'
import { logError } from '../utils/errorLogger'

export default usCentralFunctions.https.onRequest(async (request, response) => {
  try {
    new AuthController().appleSignInRedirectForAndroid(
      request,
      response,
      functions.config() as FirebaseConfig
    )
  } catch (error) {
    logError(error)
    throw error
  }
})
