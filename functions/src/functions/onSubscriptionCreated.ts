import { defaultFunctions } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import SubscriptionCreateController from '../useCase/payment/SubscriptionCreateController'
import { logError } from '../utils/errorLogger'

export default defaultFunctions.firestore
  .document(
    `${FirestoreKey.PaymentCustomers}/{authId}/${FirestoreKey.Subscriptions}/{subscriptionId}`
  )
  .onCreate(async (snapshot, _context) => {
    await new SubscriptionCreateController(snapshot.ref, snapshot.createTime)
      .onCreate()
      .catch((error) => {
        logError(error)
        throw error
      })
  })
