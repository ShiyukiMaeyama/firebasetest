import {
  CallableContext,
  HttpsError,
  Request
} from 'firebase-functions/lib/providers/https'
import * as express from 'express'
import {
  fetchAllUsers,
  fetchUsers,
  toggleUserAdminStatus
} from '../../utils/AuthUtils'
import { auth, UserIdentifier } from '../../firebaseConstant'
import { FirebaseConfig } from '../../@types/firebaseConfig'
import {
  AppleIdRepository,
  IAppleIdRepository
} from '../../repository/appleIdRepository'
import { config } from 'firebase-functions'
import { UserAccountInfo } from '../../shared-camecon/types/userAccountInfo'

export default class AuthController {
  constructor(
    readonly appleIdRepository: IAppleIdRepository = new AppleIdRepository(
      config() as FirebaseConfig
    )
  ) {}

  async toggleUserAdminStatus(
    authId: string,
    context: CallableContext
  ): Promise<boolean> {
    // Adminじゃない場合はエラーを返す
    if (!context.auth || !context.auth.token.isAdmin) {
      throw new HttpsError('permission-denied', 'Access forbidden')
    }
    return await toggleUserAdminStatus(authId)
  }

  async fetchRegisteredUsersEmails(
    context: CallableContext
  ): Promise<string[]> {
    // Adminじゃない場合はエラーを返す
    if (!context.auth || !context.auth.token.isAdmin) {
      throw new HttpsError('permission-denied', 'Access forbidden')
    }

    const allUsers = await fetchAllUsers([])
    return allUsers.map((userRecord) => userRecord.email || '')
  }

  async fetchRegisteredUsersInfo(
    identifiers: UserIdentifier[],
    context: CallableContext
  ): Promise<UserAccountInfo[]> {
    // Adminじゃない場合はエラーを返す
    if (!context.auth || !context.auth.token.isAdmin) {
      throw new HttpsError('permission-denied', 'Access forbidden')
    }
    if (!identifiers || identifiers.length === 0) {
      return []
    }

    return await fetchUsers(identifiers)
  }

  async onCall(token: string): Promise<{ [key: string]: string }> {
    const decodedToken = await auth.verifyIdToken(token)
    const customToken = await auth.createCustomToken(decodedToken.uid)
    return { token: customToken }
  }

  async onCallAppleRefreshToken(
    authorizationCode: string
  ): Promise<{ [key: string]: string }> {
    const refreshToken = await this.appleIdRepository.fetchRefreshToken(
      authorizationCode
    )
    return { refreshToken }
  }

  appleSignInRedirectForAndroid(
    request: Request,
    response: express.Response,
    config: FirebaseConfig
  ) {
    const redirect = `intent://callback?${new URLSearchParams(
      request.body
    ).toString()}#Intent;package=${
      config.root.appName // applicationId of app/build.gradle
    };scheme=signinwithapple;end`
    response.redirect(307, redirect)
  }
}
