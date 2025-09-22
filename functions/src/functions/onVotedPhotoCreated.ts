import { defaultFunctions } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import { logError } from '../utils/errorLogger'
import { VotedPhotoController } from '../useCase/voted-photo/VotedPhotoController'
import { UserRepository } from '../useCase/user/UserRepository'

export default defaultFunctions.firestore
  .document(
    `${FirestoreKey.Users}/{userDocumentId}/${FirestoreKey.VotedPhotos}/{votedPhotoId}`
  )
  .onCreate(async (snapshot, _context) => {
    await new VotedPhotoController({
      userRepository: new UserRepository(snapshot.ref.firestore)
    })
      .onVotedPhotoCreated(snapshot)
      .catch((error) => {
        logError(error)
        throw error
      })
  })
