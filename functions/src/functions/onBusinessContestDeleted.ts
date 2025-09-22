import { defaultFunctions } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import BusinessContestController from '../useCase/contest/BusinessContestController'
import { logError } from '../utils/errorLogger'
import SlackNotificator from '../utils/SlackNotificator'
import { config } from 'firebase-functions'
import { FirebaseConfig } from '../@types/firebaseConfig'

export default defaultFunctions.firestore
  .document(`${FirestoreKey.BusinessContests}/{contestId}`)
  .onDelete(async (snapshot, context) => {
    await new BusinessContestController({
      data: snapshot.data(),
      executeTimestamp: context.timestamp,
      ref: snapshot.ref,
      slackNotificator: new SlackNotificator({
        firebaseConfig: config() as FirebaseConfig
      })
    })
      .onDelete()
      .catch((error) => {
        logError(error)
        throw error
      })
  })
