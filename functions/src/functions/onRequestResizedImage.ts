import { usCentralFunctionsXXL } from '../functionConstant'
import { ResizedImageController } from '../useCase/image/ResizedImageController'
import { logError } from '../utils/errorLogger'

export default usCentralFunctionsXXL.https.onRequest(
  async (request, response) => {
    try {
      await new ResizedImageController(request).onRequestResizedImage(response)
    } catch (error) {
      const code: number = error.code || 500
      if (code !== 404) {
        logError(error)
      }
      const message: string = code === 404 ? 'Not Found' : 'Unexception Error'
      response.status(code).send(message)
    }
  }
)
