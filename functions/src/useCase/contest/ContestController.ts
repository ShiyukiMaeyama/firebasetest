import * as functions from 'firebase-functions'
import { ContestRepository } from './ContestRepository'
import { HtmlBuilder } from '../../utils/HtmlBuilder'
import { usCentralFunctions } from '../../functionConstant'
import { firestore } from '../../firebaseConstant'
import { BaseRequestController } from '../BaseRequestController'
import { IContest } from '../../shared-camecon/interfaces/contest'
import { timestampToDate } from '../../utils/timeUtils'

export default usCentralFunctions.https.onRequest(async (request, response) => {
  await new ContestController(request, response, firestore).onRequest()
})
export class ContestController extends BaseRequestController {
  private readonly contestId: string
  private readonly contestRepository: ContestRepository

  constructor(
    exrequest: functions.https.Request,
    response: functions.Response,
    _firestore: FirebaseFirestore.Firestore
  ) {
    super(exrequest, response, _firestore)
    const [, rootPath, contestId] = exrequest.path.split('/')
    this.contestId = contestId
    const isBusiness = rootPath.startsWith('business')
    this.contestRepository = new ContestRepository(this.firestore, isBusiness)
  }

  async onRequest() {
    if (!this.contestId) {
      this.response.status(404).send('not found')
      return
    }
    this.response.set('Cache-Control', 'public max-age=43200, s-maxage=86400')
    try {
      const contest = await this.contestRepository.getContest(this.contestId)
      if (!contest) {
        this.response.status(404).send('not exists')
        return
      }
      const html = this.createContestHtml(contest)
      this.setResponse(html)
    } catch (error) {
      console.error('Error!!! ' + error)
      this.response.status(500).send(error)
    }
  }

  private createContestHtml(contest: IContest): string {
    const title = `「${contest.contestTitle}」に投稿された写真`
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
