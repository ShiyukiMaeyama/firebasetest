import {
  fcmTokensCollection,
  MaxChunkSizeForInQuery,
  usersCollection
} from '../../firebaseConstant'
import { IFcmToken } from '../../shared-camecon/interfaces/fcmToken'
import { chunk } from '../../utils/batchUtils'

export default class FcmTokenRepository {
  async fetchFcmTokensWithReference(
    userReference: FirebaseFirestore.DocumentReference
  ): Promise<IFcmToken | null> {
    return await this.fetchFcmTokens(userReference.id)
  }

  async fetchAllFcmTokens(): Promise<IFcmToken[]> {
    const snapshot = await fcmTokensCollection.get()
    return snapshot.docs.map((doc) => doc.data() as IFcmToken)
  }

  async fetchFcmTokens(authId: string): Promise<IFcmToken | null> {
    const snapshot = await fcmTokensCollection.doc(authId).get()
    if (!snapshot.exists) {
      return null
    }
    return snapshot.data() as IFcmToken
  }

  async fetchMultipleAuthIdsFcmTokens(authIds: string[]): Promise<string[]> {
    const fcmTokens: IFcmToken[] = []

    for (const authIdChunk of chunk(authIds, MaxChunkSizeForInQuery)) {
      const userReferences = authIdChunk.map((authId) =>
        usersCollection.doc(authId)
      )
      const snapshot = await fcmTokensCollection
        .where('userReference', 'in', userReferences)
        .get()
      const tokens = snapshot.docs.map((doc) => doc.data() as IFcmToken)
      fcmTokens.push(...tokens)
    }

    return fcmTokens.reduce((result: string[], current: IFcmToken | null) => {
      return !!current ? result.concat(current.fcmTokens) : result
    }, [])
  }
}
