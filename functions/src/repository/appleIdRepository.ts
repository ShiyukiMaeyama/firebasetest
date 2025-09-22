import * as jwt from 'jsonwebtoken'
import { FirebaseConfig } from '../@types/firebaseConfig'
import axios from 'axios'
import qs from 'qs'

export interface IAppleIdRepository {
  fetchRefreshToken(authorizationCode: string): Promise<string>
  revokeToken(refreshToken: string): Promise<void>
}
export class AppleIdRepository implements IAppleIdRepository {
  constructor(readonly config: FirebaseConfig) {}

  async fetchRefreshToken(authorizationCode: string): Promise<string> {
    const client_secret = this.makeJWT()
    let data = {
      code: authorizationCode,
      client_id: this.config.apple.clientId,
      client_secret: client_secret,
      grant_type: 'authorization_code'
    }
    const result = await axios.post(
      `${this.config.apple.appleIdAPIUrl}/auth/token`,
      qs.stringify(data),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    )
    const refreshToken = result.data.refresh_token
    return refreshToken
  }

  async revokeToken(refreshToken: string): Promise<void> {
    const clientSecret = this.makeJWT()
    const data = {
      token: refreshToken,
      client_id: this.config.apple.clientId,
      client_secret: clientSecret,
      token_type_hint: 'refresh_token'
    }
    const result = await axios.post(
      `${this.config.apple.appleIdAPIUrl}/auth/revoke`,
      qs.stringify(data),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    )
  }

  private makeJWT(): string {
    // Path to download key file from developer.apple.com/account/resources/authkeys/list
    const privateKeyString = this.config.apple.privateKey
    const privateKey = Buffer.alloc(privateKeyString.length)
    privateKey.write(privateKeyString)
    //Sign with your team ID and key ID information.
    const token = jwt.sign(
      {
        iss: this.config.apple.teamId,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 120,
        aud: this.config.apple.appleIdAPIUrl,
        sub: this.config.apple.clientId
      },
      privateKey,
      {
        algorithm: 'ES256',
        header: {
          alg: 'ES256',
          kid: this.config.apple.keyId
        }
      }
    )
    return token
  }
}
