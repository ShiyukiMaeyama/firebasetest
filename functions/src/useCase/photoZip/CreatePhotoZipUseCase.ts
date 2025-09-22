import { PhotoDownloadRequestV2 } from '../../models/photoDownloadRequestV2'
import { PhotoRepository } from '../../repository/photoRepository'
import { PhotoDownloadRequestV2Repository } from '../../repository/photoDownloadRequestV2Repository'
import BusinessContestRepository from '../../repository/businessContestRepository'
import IEmailService from '../notification/EmailService'
import { PhotoZipService } from '../interfaces/PhotoZipService'
import { DownloadableFile } from '../interfaces/DownloadableFile'

export class CreatePhotoZipUseCase {
  constructor(
    private readonly photoRepository: PhotoRepository,
    private readonly contestRepository: BusinessContestRepository,
    private readonly downloadRequestRepository: PhotoDownloadRequestV2Repository,
    private readonly photoZipService: PhotoZipService,
    private readonly emailService: IEmailService
  ) {}

  async execute(downloadRequest: PhotoDownloadRequestV2) {
    const zipFile = await this.createZip(downloadRequest)
    await this.sendEmail(downloadRequest, zipFile)
  }

  private async createZip(downloadRequest: PhotoDownloadRequestV2) {
    const photos = await this.photoRepository.fetchPhotosByIds(
      downloadRequest.contestId,
      downloadRequest.photoIds
    )
    const photoPaths = photos.map((photo) => photo.photoImageInfo.path)
    return this.photoZipService.createZipFile(photoPaths)
  }

  private async sendEmail(
    downloadRequest: PhotoDownloadRequestV2,
    zipFile: DownloadableFile
  ) {
    const contest = await this.contestRepository.fetchContestById(
      downloadRequest.contestId
    )
    await this.emailService.sendPhotoDownloadUrl({
      authId: contest.publisher.userReference.id,
      contestTitle: contest.contestTitle,
      zipFileUrl: zipFile.downloadUrl
    })
    await this.downloadRequestRepository.update(
      downloadRequest.emailSent(zipFile.path)
    )
  }
}
