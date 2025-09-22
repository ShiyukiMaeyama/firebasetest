import { defaultFunctions } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import { logError } from '../utils/errorLogger'
import { ArchivedUserController } from '../useCase/user/ArchivedUserController'
import { auth } from '../firebaseConstant'
import { IArchivedUser } from '../shared-camecon/interfaces/user'
import { config } from 'firebase-functions'
import { FirebaseConfig } from '../@types/firebaseConfig'

export default defaultFunctions.firestore
  .document(`${FirestoreKey.ArchivedUsers}/{userId}`)
  .onCreate(async (snapshot, _context) => {
    await new ArchivedUserController(
      auth,
      snapshot.data() as IArchivedUser,
      config() as FirebaseConfig
    )
      .onCreate()
      .catch((error) => {
        logError(error)
        throw error
      })
  })
