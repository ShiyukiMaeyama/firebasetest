import { IPendingContest } from '../../shared-camecon/interfaces/contest'
import * as FirestoreKey from '../../firestoreKeys'
import { defaultFunctions } from '../../functionConstant'
import SlackNotificator from '../../utils/SlackNotificator'
import { config } from 'firebase-functions'
import { FirebaseConfig } from '../../@types/firebaseConfig'

export default defaultFunctions.firestore
  .document(
    `${FirestoreKey.Users}/{userDocumentId}/${FirestoreKey.PendingContests}/{pendingContestDocumentId}`
  )
  .onCreate(async (snapshot, _) => {
    try {
      await new PendingContestCreateController(snapshot).onCreate()
    } catch (error) {
      console.error(error)
    }
  })

/**
 * コンテストが作成されたら運営チームの通知する
 */
export class PendingContestCreateController {
  private snapshot: FirebaseFirestore.DocumentSnapshot
  private notificator = new SlackNotificator({
    firebaseConfig: config() as FirebaseConfig
  })

  constructor(snapshot: FirebaseFirestore.DocumentSnapshot) {
    this.snapshot = snapshot
  }

  async onCreate() {
    const pendingContest = this.snapshot.data() as IPendingContest
    await this.notificator.sendPendingContest(pendingContest)
  }
}
