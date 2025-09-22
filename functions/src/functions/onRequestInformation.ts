import { firestore } from '../firebaseConstant'
import { usCentralFunctions } from '../functionConstant'
import { InformationRequestController } from '../useCase/information/InformationRequestController'

export default usCentralFunctions.https.onRequest(async (request, response) => {
  await new InformationRequestController(
    request,
    response,
    firestore
  ).onRequest()
})
