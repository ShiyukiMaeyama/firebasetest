import * as FirestoreKey from '../../firestoreKeys'
import * as functions from 'firebase-functions'
import * as firebaseTools from 'firebase-tools'
import { CallableContext } from 'firebase-functions/lib/providers/https'
import { defaultFunctions } from '../../functionConstant'
import { firestore } from '../../firebaseConstant'

export default defaultFunctions.https.onCall(async (_, context) => {
  await new ScriptController(firestore).deleteUserPhotoCollections(context)
})

export class ScriptController {
  private firestore: FirebaseFirestore.Firestore

  constructor(_firestore: FirebaseFirestore.Firestore) {
    this.firestore = _firestore
  }

  async deleteUserPhotoCollections(context: CallableContext) {
    if (!(context.auth && context.auth.token && context.auth.token.isAdmin)) {
      throw new functions.https.HttpsError(
        'permission-denied',
        'Must be an administrative user to initiate delete.'
      )
    }

    const snapshot = await this.firestore.collection(FirestoreKey.Users).get()
    const collectionPaths = snapshot.docs.map((doc) => `${doc.ref.path}/photos`)

    // users/photosのコレクションを削除
    await Promise.all(
      collectionPaths.map(async (path) => {
        await firebaseTools.firestore.delete(path, {
          project: process.env.GCLOUD_PROJECT,
          recursive: true,
          yes: true,
          token: functions.config().fbtools.token
        })
      })
    )
  }
}
