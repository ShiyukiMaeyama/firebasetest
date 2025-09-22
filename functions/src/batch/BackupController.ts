import axios from 'axios'
import { defaultFunctions } from '../functionConstant'
import { credential, firebaseConfigJson } from '../firebaseConstant'

export default defaultFunctions.pubsub
  .schedule('0 3 * * *') // cron設定：毎日AM3時にバックアップを実行する
  .timeZone('Asia/Tokyo')
  .onRun(async () => {
    try {
      const accessToken = await credential
        .getAccessToken()
        .then((result) => result.access_token)
      const projectId = firebaseConfigJson.projectId
      await axios.post(
        `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default):exportDocuments`,
        { outputUriPrefix: `gs://${projectId}-firestore-backup` },
        { headers: { Authorization: `Bearer ${accessToken}` } }
      )
    } catch (err) {
      console.error(err)
    }
  })
