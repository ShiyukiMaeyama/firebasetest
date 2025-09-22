import { defaultFunctions } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import { logError } from '../utils/errorLogger'
import { config } from 'firebase-functions'
import { FirebaseConfig } from '../@types/firebaseConfig'
import { BotVoteController } from '../useCase/vote/BotVoteController'
import { TBotVoteTrigger } from '../shared-camecon/interfaces/botVoteTrigger'

export default defaultFunctions.firestore
  .document(`${FirestoreKey.BotVoteTriggers}/{id}`)
  .onCreate(async (snapshot, _) => {
    await new BotVoteController(
      snapshot.ref.firestore,
      snapshot.data() as TBotVoteTrigger,
      (config() as FirebaseConfig).root.botAuthIds
    )
      .giveVote()
      .catch((error) => {
        logError(error)
        throw error
      })
  })
