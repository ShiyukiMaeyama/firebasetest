import moment from 'moment-timezone'
import { auth } from '../../firebaseConstant'
import BusinessUserRepository from '../../repository/businessUserRepository'
import {
  CallableContext,
  HttpsError
} from 'firebase-functions/lib/providers/https'

moment.tz.setDefault('Asia/Tokyo')

/**
 *
 */
export class BusinessAccessibleUserController {
  private firestore: FirebaseFirestore.Firestore

  constructor(_firestore: FirebaseFirestore.Firestore) {
    this.firestore = _firestore
  }

  /**
   * /dashboard等で企業ページを表示可能かどうか調べる
   * @param data = {businessAuthId:string, userAuthId:string}
   * @param context
   */
  async checkBusinessAccessibleUser(
    data: { businessAuthId: string; userAuthId: string },
    context: CallableContext
  ): Promise<boolean> {
    const businessAuthId = data.businessAuthId
    const userAuthId = data.userAuthId
    if (!context.auth) {
      throw new HttpsError('permission-denied', 'Access forbidden')
    }
    if (!businessAuthId || !userAuthId) {
      throw new HttpsError('permission-denied', 'format incorrect')
    }
    const bizRepo = new BusinessUserRepository(this.firestore)
    let bizIds: string[] = []
    bizIds = context.auth.token?.accessibleBusinessIds ?? bizIds
    const res = await bizRepo.checkBusinessAccessibleUser(
      businessAuthId,
      userAuthId
    )
    if (res) {
      if (!bizIds.includes(businessAuthId)) {
        bizIds.push(businessAuthId)
        await auth.setCustomUserClaims(userAuthId, {
          accessibleBusinessIds: bizIds
        })
      }
      return true
    } else {
      const index = bizIds.indexOf(businessAuthId)
      if (index > -1) {
        bizIds.splice(index, 1)
      }
    }

    if (context.auth.token.isAdmin) {
      return true
    }
    return false
  }
}
