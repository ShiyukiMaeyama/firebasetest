import { asiaFunctions8Gb } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import { logError } from '../utils/errorLogger'
import { PhotoDownloadRequestController } from '../useCase/photo-download-request/PhotoDownloadRequestController'
import { auth, bucket } from '../firebaseConstant'
import { PhotoDownloadRequestRepository } from '../repository/photoDownloadRequestRepository'
import { EmailService } from '../useCase/notification/EmailService'

export default asiaFunctions8Gb.firestore
  .document(
    `${FirestoreKey.BusinessContests}/{contestDocumentId}/${FirestoreKey.PhotoDownloadRequests}/{photoDocumentId}`
  )
  .onCreate(async (snapshot, _context) => {
    await new PhotoDownloadRequestController({
      bucket: bucket,
      photoDownloadRequestRepository: new PhotoDownloadRequestRepository(
        snapshot.ref.firestore
      ),
      emailService: new EmailService(auth)
    })
      .onCreated(snapshot)
      .catch((error) => {
        logError(error)
        throw error
      })
  })
