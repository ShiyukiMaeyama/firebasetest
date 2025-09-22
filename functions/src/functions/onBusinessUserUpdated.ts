import { defaultFunctions } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import BusinessUserController from '../useCase/business/BusinessUserController'
import { IBusinessUser } from '../shared-camecon/interfaces/user'
import { logError } from '../utils/errorLogger'

export default defaultFunctions.firestore
  .document(`${FirestoreKey.BusinessUsers}/{businessUserId}`)
  .onUpdate(async (change, context) => {
    const beforeBusinessUser = change.before.data() as IBusinessUser
    const afterBusinessUser = change.after.data() as IBusinessUser
    await new BusinessUserController({
      executeTimestamp: context.timestamp,
      ref: change.after.ref
    })
      .onUpdate(beforeBusinessUser, afterBusinessUser)
      .catch((error) => {
        logError(error)
        throw error
      })
  })
