import { defaultFunctions } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import { storage } from '../firebaseConstant'
import { PhotoDeleteController } from '../useCase/photo/PhotoDeleteController'
import { UserRepository } from '../useCase/user/UserRepository'
import { logError } from '../utils/errorLogger'
import TagRepository from '../repository/tagRepository'
import { MeilisearchRepository } from '../repository/meilisearchRepository'
import { config } from 'firebase-functions'
import { FirebaseConfig } from '../@types/firebaseConfig'

export default defaultFunctions.firestore
  .document(
    `${FirestoreKey.BusinessContests}/{contestDocumentId}/${FirestoreKey.Photos}/{photoDocumentId}`
  )
  .onDelete(async (snapshot, _context) => {
    await new PhotoDeleteController({
      storage,
      userRepository: new UserRepository(snapshot.ref.firestore),
      tagRepository: new TagRepository(snapshot.ref.firestore),
      meilisearchRepository: new MeilisearchRepository()
    })
      .onPhotoDeleted(snapshot)
      .catch((error) => {
        logError(error)
        throw error
      })
  })
