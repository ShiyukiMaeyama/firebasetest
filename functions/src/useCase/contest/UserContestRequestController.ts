import * as functions from 'firebase-functions'
import { HtmlBuilder } from '../../utils/HtmlBuilder'
import { UserContestRepository } from './UserContestRepository'
import { BaseRequestController } from '../BaseRequestController'
import { IUserContest } from '../../shared-camecon/interfaces/contest'
import { timestampToDate } from '../../utils/timeUtils'

export class UserContestRequestController extends BaseRequestController {
  private readonly contestId: string
  private readonly userId: string
  private readonly contestRepository: UserContestRepository

  constructor(
    exrequest: functions.https.Request,
    response: functions.Response,
    _firestore: FirebaseFirestore.Firestore
  ) {
    super(exrequest, response, _firestore)
    this.contestRepository = new UserContestRepository(this.firestore)
    // cf: https://dev.camecon.me/user/mogmet/contest/b0GAv9Py7qIO6jQEhzct
    const [, , userId, , contestId] = exrequest.path.split('/')
    this.contestId = contestId
    this.userId = userId
  }

  async onRequest() {
    if (!this.contestId || !this.userId) {
      this.response.status(404).send('not found')
      return
    }
    this.response.set('Cache-Control', 'public max-age=43200, s-maxage=86400')
    const contest = await this.contestRepository.getContest(this.contestId)
    if (!contest) {
      this.response.status(404).send('not exists')
      return
    }
    const html = this.createContestHtml(contest)
    this.setResponse(html)
  }

  private createContestHtml(contest: IUserContest): string {
    const title = `${contest.publisher.username}さんが作成したコンテスト「${contest.contestTitle}」に投稿された写真`
    const description = `気軽に投稿できるフォトコンテストサイトCamecon(カメコン)の「${contest.contestTitle}」に投稿された写真をチェック。${contest.contestDetail}`
    return HtmlBuilder.ogpHtml({
      lastUpdatedAt: timestampToDate(contest.updatedAt),
      ogpImageInfo: contest.contestImageInfo,
      pageUrl: this.pageUrl,
      nuxtPageUrl: this.nuxtPageUrl,
      title,
      description
    })
  }
}
