import { defaultFunctions } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import BusinessUserRepository from '../repository/businessUserRepository'
import { logError } from '../utils/errorLogger'

export default defaultFunctions.firestore
  .document(
    `${FirestoreKey.BusinessUsers}/{userId}/${FirestoreKey.Followers}/{followerId}`
  )
  .onDelete(async (snapshot, context) => {
    await new BusinessUserRepository(snapshot.ref.firestore)
      .incrementFollowerCount({
        businessUserAuthId: context.params.userId,
        incrementValue: -1
      })
      .catch((error) => {
        logError(error)
        throw error
      })
  })
