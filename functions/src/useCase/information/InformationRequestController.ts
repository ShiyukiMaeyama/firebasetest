import * as functions from 'firebase-functions'
import { HtmlBuilder } from '../../utils/HtmlBuilder'
import { InformationRepository } from './InformationRepository'
import { BaseRequestController } from '../BaseRequestController'
import { IInformation } from '../../shared-camecon/interfaces/information'
import { timestampToDate } from '../../utils/timeUtils'

export class InformationRequestController extends BaseRequestController {
  private readonly informationId: string
  private readonly repository: InformationRepository

  constructor(
    exrequest: functions.https.Request,
    response: functions.Response,
    _firestore: FirebaseFirestore.Firestore
  ) {
    super(exrequest, response, _firestore)
    this.repository = new InformationRepository()
    const [, , informationId] = exrequest.path.split('/')
    this.informationId = informationId
  }

  async onRequest() {
    if (!this.informationId) {
      this.response.status(404).send('not found')
      return
    }
    this.response.set('Cache-Control', 'public max-age=86400, s-maxage=86400')
    try {
      const data = await this.repository.getInformation(this.informationId)
      if (!data) {
        this.response.status(404).send('not exists')
        return
      }
      const html = this.createInformationHtml(data)
      this.setResponse(html)
    } catch (error) {
      console.error('Error!!! ' + error)
      this.response.status(500).send(error)
    }
  }

  private createInformationHtml(information: IInformation): string {
    const limitDescriptionCount = 300
    const title = information.title
    const description = information.body
      .replace(/<("[^"]*"|'[^']*'|[^'">])*>/g, '')
      .substring(0, limitDescriptionCount)
    return HtmlBuilder.ogpHtml({
      lastUpdatedAt: timestampToDate(information.updatedAt),
      ogpImageInfo: null,
      pageUrl: this.pageUrl,
      nuxtPageUrl: this.nuxtPageUrl,
      title,
      description
    })
  }
}
