import admin from 'firebase-admin'

import {
  CallableContext,
  HttpsError
} from 'firebase-functions/lib/providers/https'
import { SignupRequestParams } from '../../models/signupRequestParams'
import BusinessUserRepository from '../../repository/businessUserRepository'

export class SignupController {
  private firestore: FirebaseFirestore.Firestore
  private auth: admin.auth.Auth

  constructor(firestore: FirebaseFirestore.Firestore, auth: admin.auth.Auth) {
    this.firestore = firestore
    this.auth = auth
  }

  /**
   * ビジネスユーザーを作成する。
   * AdminユーザーがこのCFを呼んでる場合、ビジネスユーザーに stripeRole と チケットを一枚付与する。
   * @param context
   * @param params
   */
  async signupBusinessUser(
    context: CallableContext,
    params: SignupRequestParams
  ) {
    const isAdmin = context.auth?.token.isAdmin || false

    if (!isAdmin && context.auth) {
      throw new HttpsError('failed-precondition', 'invalid-auth')
    }

    const user = await this.auth
      .createUser({
        email: params.email,
        password: params.password
      })
      .catch((error) => {
        throw new HttpsError('failed-precondition', error.code)
      })

    await this.auth.setCustomUserClaims(user.uid, {
      stripeRole: isAdmin ? 'light' : 'none'
    })

    await new BusinessUserRepository(this.firestore)
      .createBusinessUser({
        authId: user.uid,
        ticketCount: isAdmin ? 1 : 0
      })
      .catch(async (error) => {
        await this.auth.deleteUser(user.uid)
        throw new HttpsError('internal', 'could not create user')
      })
  }
}
