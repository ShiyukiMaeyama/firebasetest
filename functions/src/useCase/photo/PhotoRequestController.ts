import * as functions from 'firebase-functions'
import { PhotoRepository } from './PhotoRepository'
import { HtmlBuilder } from '../../utils/HtmlBuilder'
import { firestore } from '../../firebaseConstant'
import { usCentralFunctions } from '../../functionConstant'
import { BaseRequestController } from '../BaseRequestController'
import { IPhoto } from '../../shared-camecon/interfaces/photo'
import { timestampToDate } from '../../utils/timeUtils'

export default usCentralFunctions.https.onRequest(async (request, response) => {
  await new PhotoRequestController(request, response, firestore).onRequest()
})

export class PhotoRequestController extends BaseRequestController {
  private readonly contestId: string
  private readonly photoId: string
  private readonly photoRepository: PhotoRepository

  constructor(
    exrequest: functions.https.Request,
    response: functions.Response,
    _firestore: FirebaseFirestore.Firestore
  ) {
    super(exrequest, response, _firestore)
    const [, rootPath, contestId, , photoId] = exrequest.path.split('/')
    this.contestId = contestId
    this.photoId = photoId
    const isBusiness = rootPath.startsWith('business')
    this.photoRepository = new PhotoRepository(isBusiness)
  }

  async onRequest() {
    if (!this.contestId) {
      this.response.status(404).send('not found')
      return
    }
    this.response.set('Cache-Control', 'public max-age=43200, s-maxage=86400')
    try {
      const photo = await this.photoRepository.getPhoto(
        this.firestore,
        this.contestId,
        this.photoId
      )
      if (!photo) {
        this.response.status(404).send('not exists')
        return
      }
      const html = this.createContestHtml(photo)
      this.setResponse(html)
    } catch (error) {
      console.error('Error!!! ' + error)
      this.response.status(500).send(error)
    }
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
