import { defaultFunctions } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import PhotoController from '../useCase/photo/PhotoController'
import { IPhoto } from '../shared-camecon/interfaces/photo'
import { logError } from '../utils/errorLogger'
import { UserRepository } from '../useCase/user/UserRepository'
import { ContestParticipantRepository } from '../repository/contestParticipantRepository'
import TagRepository from '../repository/tagRepository'
import { MeilisearchRepository } from '../repository/meilisearchRepository'
import { config } from 'firebase-functions'
import { FirebaseConfig } from '../@types/firebaseConfig'

export default defaultFunctions.firestore
  .document(
    `${FirestoreKey.BusinessContests}/{contestDocumentId}/${FirestoreKey.Photos}/{photoDocumentId}`
  )
  .onUpdate(async (change, _context) => {
    const beforePhoto = change.before.data() as IPhoto
    const afterPhoto = change.after.data() as IPhoto
    const firestore = change.before.ref.firestore
    await new PhotoController({
      reference: change.after.ref,
      userRepository: new UserRepository(firestore),
      contestParticipantRepository: new ContestParticipantRepository(
        firestore,
        {
          contestReference: change.after.ref.parent.parent
        }
      ),
      tagRepository: new TagRepository(firestore),
      meilisearchRepository: new MeilisearchRepository()
    })
      .onUpdate(beforePhoto, afterPhoto)
      .catch((error) => {
        logError(error)
        throw error
      })
  })
