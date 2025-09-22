import { defaultFunctions } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import BusinessContestController from '../useCase/contest/BusinessContestController'
import { IBusinessContest } from '../shared-camecon/interfaces/contest'
import { logError } from '../utils/errorLogger'
import SlackNotificator from '../utils/SlackNotificator'
import { config } from 'firebase-functions'
import { FirebaseConfig } from '../@types/firebaseConfig'

export default defaultFunctions.firestore
  .document(`${FirestoreKey.BusinessContests}/{contestId}`)
  .onUpdate(async (change, context) => {
    const beforeBusinessContest = change.before.data() as IBusinessContest
    const afterSnapshot = change.after
    await new BusinessContestController({
      data: afterSnapshot.data(),
      executeTimestamp: context.timestamp,
      ref: afterSnapshot.ref,
      slackNotificator: new SlackNotificator({
        firebaseConfig: config() as FirebaseConfig
      })
    })
      .onUpdate(beforeBusinessContest)
      .catch((error) => {
        logError(error)
        throw error
      })
  })
