import { defaultFunctions } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import PhotoController from '../useCase/photo/PhotoController'
import ClarifaiRepository from '../repository/ClarifaiRepository'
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
    `${FirestoreKey.Contests}/{contestDocumentId}/${FirestoreKey.Photos}/{photoDocumentId}`
  )
  .onCreate(async (snapshot, _context) => {
    const photoData = snapshot.data() as IPhoto
    await new PhotoController({
      reference: snapshot.ref,
      userRepository: new UserRepository(snapshot.ref.firestore),
      clarifaiRepository: new ClarifaiRepository(),
      contestParticipantRepository: new ContestParticipantRepository(
        snapshot.ref.firestore,
        {
          contestReference: snapshot.ref.parent.parent
        }
      ),
      tagRepository: new TagRepository(snapshot.ref.firestore),
      meilisearchRepository: new MeilisearchRepository()
    })
      .onCreate(photoData)
      .catch((error) => {
        logError(error)
        throw error
      })
  })
