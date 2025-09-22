import * as functions from 'firebase-functions'
import { PhotoRepository } from './PhotoRepository'
import { HtmlBuilder } from '../../utils/HtmlBuilder'
import { UserContestRepository } from '../contest/UserContestRepository'
import { BaseRequestController } from '../BaseRequestController'
import { IPhoto } from '../../shared-camecon/interfaces/photo'
import { timestampToDate } from '../../utils/timeUtils'

export default class UserPhotoRequestController extends BaseRequestController {
  private readonly userId: string
  private readonly contestId: string
  private readonly photoId: string
  private readonly photoRepository: PhotoRepository
  private readonly userContestRepository: UserContestRepository

  constructor(
    exrequest: functions.https.Request,
    response: functions.Response,
    _firestore: FirebaseFirestore.Firestore
  ) {
    super(exrequest, response, _firestore)
    this.photoRepository = new PhotoRepository()
    // cf: https://dev.camecon.me/user/mogmet/contest/b0GAv9Py7qIO6jQEhzct/photo/mj8Hi2ngRvufngjdFNkW
    const [, , userId, , contestId, , photoId] = exrequest.path.split('/')
    this.userId = userId
    this.contestId = contestId
    this.photoId = photoId
    this.userContestRepository = new UserContestRepository(_firestore)
  }

  async onRequest() {
    if (!this.contestId) {
      this.response.status(404).send('not found')
      return
    }
    this.response.set('Cache-Control', 'public max-age=43200, s-maxage=86400')
    const contest = await this.userContestRepository.getContest(this.contestId)
    if (!contest) {
      this.response.status(404).send('not exists')
      return
    }
    const photo = await this.photoRepository.getPhotoFromContestReference(
      contest.reference,
      this.photoId
    )
    if (!photo) {
      this.response.status(404).send('not exists')
      return
    }
    const html = this.createContestHtml(photo)
    this.setResponse(html)
  }

  private createContestHtml(photo: IPhoto): string {
    const username = photo.username ?? '名無し'
    const userTitle = `@${photo.userId}(${username})さん`
    const title = `「${photo.photoTitle}」by ${userTitle}`
    const description = `気軽に投稿できるフォトコンテストサイトCamecon[カメコン]の「${photo.contest.contestTitle}」に投稿された写真です。${userTitle}の投稿した写真は？「${photo.photoTitle}」${photo.photoDetail}`
    return HtmlBuilder.ogpHtml({
      lastUpdatedAt: timestampToDate(photo.updatedAt),
      ogpImageInfo: photo.photoImageInfo,
      pageUrl: this.pageUrl,
      nuxtPageUrl: this.nuxtPageUrl,
      title,
      description
    })
  }
}
