import * as functions from 'firebase-functions'
import { UserRepository } from './UserRepository'
import { HtmlBuilder } from '../../utils/HtmlBuilder'
import { firestore } from '../../firebaseConstant'
import { IUser } from '../../shared-camecon/interfaces/user'
import { BaseRequestController } from '../BaseRequestController'
import { timestampToDate } from '../../utils/timeUtils'

export default functions.https.onRequest(async (request, response) => {
  await new UserRequestController(request, response, firestore).onRequest()
})

export class UserRequestController extends BaseRequestController {
  private readonly userId: string
  private readonly userRepository: UserRepository

  constructor(
    exrequest: functions.https.Request,
    response: functions.Response,
    _firestore: FirebaseFirestore.Firestore
  ) {
    super(exrequest, response, _firestore)
    this.userRepository = new UserRepository(_firestore)
    const [, , userId] = exrequest.path.split('/')
    this.userId = userId
  }

  async onRequest() {
    if (!this.userId) {
      this.response.status(404).send('not found')
      return
    }
    this.response.set('Cache-Control', 'public max-age=43200, s-maxage=86400')
    try {
      const user = await this.userRepository.getUserByUserId(this.userId)
      if (!user) {
        this.response.status(404).send('not exists')
        return
      }
      const html = this.createContestHtml(user)
      this.setResponse(html)
    } catch (error) {
      console.error('Error!!! ' + error)
      this.response.status(500).send(error)
    }
  }

  private createContestHtml(user: IUser): string {
    const username = user.username ?? '名無し'
    const usernameTitle = `${user.userId}(${username})さん`
    const description = `気軽に投稿できるフォトコンテストサイトCamecon[カメコン]の${usernameTitle}のプロフィールです。${user.profile}`
    return HtmlBuilder.ogpHtml({
      lastUpdatedAt: timestampToDate(user.updatedAt),
      ogpImageInfo: user.userImageInfo || null,
      pageUrl: this.pageUrl,
      nuxtPageUrl: this.nuxtPageUrl,
      title: usernameTitle,
      description
    })
  }
}
