import { ProductRequestController } from '../useCase/product/ProductRequestController'
import { usCentralFunctions } from '../functionConstant'
import { firestore } from '../firebaseConstant'
import { logError } from '../utils/errorLogger'

export default usCentralFunctions.https.onRequest(async (request, response) => {
  await new ProductRequestController(request, response, firestore)
    .onRequest()
    .catch((error) => {
      logError(error)
      throw error
    })
})
