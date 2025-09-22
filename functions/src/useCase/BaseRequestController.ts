import * as functions from 'firebase-functions'

export class BaseRequestController {
  protected readonly response: functions.Response
  protected readonly firestore: FirebaseFirestore.Firestore
  protected readonly nuxtPageUrl: string
  protected readonly pageUrl: string

  constructor(
    exrequest: functions.https.Request,
    response: functions.Response,
    _firestore: FirebaseFirestore.Firestore
  ) {
    this.response = response
    this.firestore = _firestore
    const domain =
      exrequest.hostname === 'localhost' ? 'localhost:5000' : exrequest.hostname
    const scheme = domain.startsWith('localhost') ? 'http' : 'https'
    const siteUrl = `${scheme}://${domain}`
    const path = exrequest.path.slice(1)
    this.pageUrl = `${siteUrl}/${path}`
    this.nuxtPageUrl = `${siteUrl}/_${path}`
  }

  setResponse(html: string) {
    this.response.status(200).header('Location', this.nuxtPageUrl).end(html)
  }
}
