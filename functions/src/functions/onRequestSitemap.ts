import { usCentralFunctions8Gb } from '../functionConstant'
import { firestore } from '../firebaseConstant'
import SitemapController from '../useCase/sitemap/SitemapController'
import { logError } from '../utils/errorLogger'

export default usCentralFunctions8Gb.https.onRequest(
  async (_request, response) => {
    await new SitemapController(response, firestore)
      .onRequest()
      .catch((error) => {
        logError(error)
        throw error
      })
  }
)
