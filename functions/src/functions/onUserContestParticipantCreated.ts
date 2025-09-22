import { defaultFunctions } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import { logError } from '../utils/errorLogger'
import { ContestParticipants } from '../firestoreKeys'
import ContestParticipantController from '../useCase/contestParticipant/ContestParticipantController'
import { ContestParticipantSummaryRepository } from '../repository/contestParticipantSummaryRepository'
import { UserRepository } from '../useCase/user/UserRepository'

export default defaultFunctions.firestore
  .document(
    `${FirestoreKey.Users}/{authId}/${FirestoreKey.UserContests}/{contestId}/${ContestParticipants}/{participantAuthId}`
  )
  .onCreate(async (snapshot, context) => {
    await new ContestParticipantController({
      snapshot: snapshot,
      contestParticipantSummaryRepository:
        new ContestParticipantSummaryRepository({
          contestReference: snapshot.ref.parent.parent
        }),
      userRepository: new UserRepository(snapshot.ref.firestore)
    })
      .onCreate()
      .catch((error) => {
        logError(error)
        throw error
      })
  })
