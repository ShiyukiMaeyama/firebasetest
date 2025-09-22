import { defaultFunctions } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import SubscriptionUpdateController from '../useCase/payment/SubscriptionUpdateController'
import { logError } from '../utils/errorLogger'

export default defaultFunctions.firestore
  .document(
    `${FirestoreKey.PaymentCustomers}/{authId}/${FirestoreKey.Subscriptions}/{subscriptionId}`
  )
  .onUpdate(async (change, _context) => {
    await new SubscriptionUpdateController(change.before, change.after)
      .onUpdate()
      .catch((error) => {
        logError(error)
        throw error
      })
  })
