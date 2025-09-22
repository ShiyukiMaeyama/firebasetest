import * as functions from 'firebase-functions'
import BusinessUserRepository from '../../repository/businessUserRepository'
import { HtmlBuilder } from '../../utils/HtmlBuilder'
import { firestore } from '../../firebaseConstant'
import { BaseRequestController } from '../BaseRequestController'
import { timestampToDate } from '../../utils/timeUtils'
import { IBusinessUser } from '../../shared-camecon/interfaces/user'

export default functions.https.onRequest(async (request, response) => {
  await new BusinessUserRequestController(
    request,
    response,
    firestore
  ).onRequest()
})

export class BusinessUserRequestController extends BaseRequestController {
  private readonly userId: string
  private readonly repository: BusinessUserRepository

  constructor(
    exrequest: functions.https.Request,
    response: functions.Response,
    _firestore: FirebaseFirestore.Firestore
  ) {
    super(exrequest, response, _firestore)
    const [, , userId] = exrequest.path.split('/')
    this.userId = userId
    this.repository = new BusinessUserRepository(firestore)
  }

  async onRequest() {
    if (!this.userId) {
      this.response.status(404).send('not found')
      return
    }
    this.response.set('Cache-Control', 'public max-age=43200, s-maxage=86400')
    try {
      const user = await this.repository.getBusinessUserByUserId(this.userId)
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

  private createContestHtml(user: IBusinessUser): string {
    const description = `気軽に投稿できるフォトコンテストサイトCamecon[カメコン]でフォトコンテストを開催する${user.username}のプロフィールです。${user.profile}`
    return HtmlBuilder.ogpHtml({
      lastUpdatedAt: timestampToDate(user.updatedAt),
      ogpImageInfo: user.userImageInfo || null,
      pageUrl: this.pageUrl,
      nuxtPageUrl: this.nuxtPageUrl,
      title: user.username,
      description
    })
  }
}
