import admin from 'firebase-admin'
import { IArchivedUser } from '../../shared-camecon/interfaces/user'
import { HttpsError } from 'firebase-functions/lib/providers/https'
import SlackNotificator from '../../utils/SlackNotificator'
import { FirebaseConfig } from '../../@types/firebaseConfig'
import {
  AppleIdRepository,
  IAppleIdRepository
} from '../../repository/appleIdRepository'

export class ArchivedUserController {
  constructor(
    private readonly auth: admin.auth.Auth,
    private readonly data: IArchivedUser,
    private readonly config: FirebaseConfig,
    private readonly slackNotificator: SlackNotificator = new SlackNotificator({
      firebaseConfig: config
    }),
    private readonly appleIdRepository: IAppleIdRepository = new AppleIdRepository(
      config
    )
  ) {
    if (!data) {
      throw new HttpsError('invalid-argument', 'no data')
    }
  }

  async onCreate(): Promise<void> {
    const token = await this.auth.verifyIdToken(this.data.refreshToken)
    const user = await this.auth.getUser(token.uid)
    if (user.providerData.some((value) => value.providerId === 'apple.com')) {
      await this.revokeAppleToken()
    }
    await this.auth.revokeRefreshTokens(token.uid)
    await this.auth.deleteUser(this.data.authId)
    await this.slackNotificator.sendDeletedUser(this.data)
  }
  private async revokeAppleToken(): Promise<void> {
    if (!this.data.appleRefreshToken) {
      return
    }
    await this.appleIdRepository.revokeToken(this.data.appleRefreshToken)
  }
}
