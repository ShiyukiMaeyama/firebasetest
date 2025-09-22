import { defaultFunctions } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import { ReportController } from '../useCase/report/ReportController'
import { logError } from '../utils/errorLogger'

export default defaultFunctions.firestore
  .document(`${FirestoreKey.Reports}/{reportDocumentId}`)
  .onCreate(async (snapshot, _context) => {
    await new ReportController(snapshot).onCreate().catch((error) => {
      logError(error)
      throw error
    })
  })
