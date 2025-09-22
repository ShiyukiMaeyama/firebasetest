import UserPhotoRequestController from '../useCase/photo/UserPhotoRequestController'
import { usCentralFunctions } from '../functionConstant'
import { firestore } from '../firebaseConstant'
import { logError } from '../utils/errorLogger'

export default usCentralFunctions.https.onRequest(async (request, response) => {
  await new UserPhotoRequestController(request, response, firestore)
    .onRequest()
    .catch((error) => {
      logError(error)
      response.status(500).send(error)
    })
})
