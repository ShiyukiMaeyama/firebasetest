import * as admin from 'firebase-admin'
import { Change } from 'firebase-functions'
import { defaultFunctions } from '../../functionConstant'
import * as FirestoreKey from '../../firestoreKeys'
import { auth } from '../../firebaseConstant'
import { IRole } from '../../shared-camecon/interfaces/role'

export default defaultFunctions.firestore
  .document(`${FirestoreKey.Roles}/{authId}`)
  .onWrite(async (change, context) => {
    await new RoleController(auth).onRoleUpdated(context.params.authId, change)
  })

export class RoleController {
  private auth: admin.auth.Auth

  constructor(_auth: admin.auth.Auth) {
    this.auth = _auth
  }

  async onRoleUpdated(
    authId: string,
    change: Change<FirebaseFirestore.DocumentSnapshot>
  ) {
    const beforeRole = change.before.data() as IRole
    const afterRole = change.after.data() as IRole

    // 無限ループ対策
    if (!this.shouldUpdateClaims(beforeRole, afterRole)) {
      return
    }

    try {
      const { updatedAt, ...newRole } = afterRole

      // 1000文字以上のcustom claimsは設定できないのでチェックする
      const stringifiedClaims = JSON.stringify(newRole)
      if (stringifiedClaims.length > 1000) {
        throw new Error('新しいCustom Claimsのサイズは1000文字を超えてます')
      }

      // 権限を更新
      await this.auth.setCustomUserClaims(authId, newRole)

      // updatedAtを更新
      await change.after.ref.update({
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        ...newRole
      })
    } catch (error) {
      console.error(error)
      throw error
    }
  }

  shouldUpdateClaims(before: IRole | undefined, after: IRole) {
    const beforeUpdatedAt = before?.updatedAt as admin.firestore.Timestamp
    const afterUpdatedAt = after.updatedAt as admin.firestore.Timestamp
    return !(
      beforeUpdatedAt &&
      afterUpdatedAt &&
      !beforeUpdatedAt.isEqual(afterUpdatedAt)
    )
  }
}
