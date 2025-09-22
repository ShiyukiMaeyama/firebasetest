import { defaultFunctions } from '../functionConstant'
import { logError } from '../utils/errorLogger'
import { GenerateClarifaiTagsParams } from '../models/generateClarifaiTagsParams'
import {
  CallableContext,
  HttpsError
} from 'firebase-functions/lib/providers/https'
import { PhotoRepository } from '../useCase/photo/PhotoRepository'
import { firestore } from '../firebaseConstant'

export default defaultFunctions.https.onCall(
  async (
    { photoReferencePath }: GenerateClarifaiTagsParams,
    context: CallableContext
  ) => {
    if (!context.auth?.token.isAdmin) {
      throw new HttpsError('failed-precondition', 'Forbidden')
    }
    try {
      return await new PhotoRepository().generateTagsForPhoto({
        firestore,
        photoReferencePath
      })
    } catch (error) {
      logError(error)
      throw new HttpsError('internal', error)
    }
  }
)
