import { asiaFunctions8Gb } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import { PhotoDownloadRequestV2 } from '../models/photoDownloadRequestV2'
import { PhotoDownloadRequestV2DocumentData } from '../shared-camecon/interfaces/photoDownloadRequestV2'
import { timestampToDate } from '../utils/timeUtils'
import { CreatePhotoZipUseCase } from '../useCase/photoZip/CreatePhotoZipUseCase'
import { PhotoRepository } from '../repository/photoRepository'
import BusinessContestRepository from '../repository/businessContestRepository'
import { PhotoDownloadRequestV2Repository } from '../repository/photoDownloadRequestV2Repository'
import { PhotoZipStorageService } from '../infra/PhotoZipStorageService'
import { auth, bucket, firestore } from '../firebaseConstant'
import { EmailService } from '../useCase/notification/EmailService'
import { logError } from '../utils/errorLogger'

export default asiaFunctions8Gb.firestore
  .document(
    `${FirestoreKey.BusinessContests}/{contestDocumentId}/${FirestoreKey.PhotoDownloadRequestsV2}/{photoDocumentId}`
  )
  .onCreate(async (snapshot, _context) => {
    const downloadRequest = reconstructDownloadRequest(snapshot)
    const createZipUseCase = createUseCase()

    await createZipUseCase.execute(downloadRequest).catch((error) => {
      logError(error)
      throw error
    })
  })

const reconstructDownloadRequest = (
  snapshot: FirebaseFirestore.DocumentSnapshot
) => {
  const data = snapshot.data() as PhotoDownloadRequestV2DocumentData

  return PhotoDownloadRequestV2.reconstruct({
    requestId: snapshot.id,
    contestId: snapshot.ref.parent.parent?.id!,
    photoIds: data.photoIds,
    status: 'pending',
    requestedAt: timestampToDate(data.requestedAt),
    zipFilePath: null,
    emailSentAt: null
  })
}

const createUseCase = () => {
  const photoRepository = new PhotoRepository(firestore)
  const contestRepository = new BusinessContestRepository(firestore)
  const downloadRequestRepository = new PhotoDownloadRequestV2Repository(
    firestore
  )
  const photoZipService = new PhotoZipStorageService(bucket)
  const emailService = new EmailService(auth)

  return new CreatePhotoZipUseCase(
    photoRepository,
    contestRepository,
    downloadRequestRepository,
    photoZipService,
    emailService
  )
}
