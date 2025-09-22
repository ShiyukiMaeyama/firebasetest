import { defaultFunctions } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import PhotoController from '../useCase/photo/PhotoController'
import { IPhoto } from '../shared-camecon/interfaces/photo'
import { logError } from '../utils/errorLogger'
import { UserRepository } from '../useCase/user/UserRepository'
import { ContestParticipantRepository } from '../repository/contestParticipantRepository'
import TagRepository from '../repository/tagRepository'
import { MeilisearchRepository } from '../repository/meilisearchRepository'

export default defaultFunctions.firestore
  .document(
    `${FirestoreKey.Users}/{userId}/${FirestoreKey.UserContests}/{userContestDocumentId}/${FirestoreKey.Photos}/{photoDocumentId}`
  )
  .onUpdate(async (change, _context) => {
    const beforePhoto = change.before.data() as IPhoto
    const afterPhoto = change.after.data() as IPhoto
    await new PhotoController({
      reference: change.after.ref,
      userRepository: new UserRepository(change.before.ref.firestore),
      contestParticipantRepository: new ContestParticipantRepository(
        change.before.ref.firestore,
        {
          contestReference: change.after.ref.parent.parent
        }
      ),
      tagRepository: new TagRepository(change.before.ref.firestore),
      meilisearchRepository: new MeilisearchRepository()
    })
      .onUpdate(beforePhoto, afterPhoto)
      .catch((error) => {
        logError(error)
        throw error
      })
  })
