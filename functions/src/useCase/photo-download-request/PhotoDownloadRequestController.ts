import { PhotoDownloadRequestRepository } from '../../repository/photoDownloadRequestRepository'
import JSZip from 'jszip'
import path from 'path'
import { tmpdir } from 'os'
import * as fs from 'fs'
import { unlinkSync } from 'fs'
import { Bucket } from '@google-cloud/storage'
import { ulid } from 'ulid'
import IEmailService from '../notification/EmailService'
import { firestore } from 'firebase-admin'
import DocumentReference = firestore.DocumentReference
import { IBusinessContest } from '../../shared-camecon/interfaces/contest'

export class PhotoDownloadRequestController {
  private readonly bucket: Bucket
  private readonly photoDownloadRequestRepository: PhotoDownloadRequestRepository
  private readonly emailService: IEmailService

  constructor({
    bucket,
    photoDownloadRequestRepository,
    emailService
  }: {
    bucket: Bucket
    photoDownloadRequestRepository: PhotoDownloadRequestRepository
    emailService: IEmailService
  }) {
    this.bucket = bucket
    this.emailService = emailService
    this.photoDownloadRequestRepository = photoDownloadRequestRepository
  }

  async onCreated(snapshot: FirebaseFirestore.DocumentSnapshot) {
    const contestReference = snapshot.ref.parent.parent!
    const contestId = contestReference.id
    const buffer = await this.createZipFile(contestId)
    const zipFilePath = await this.uploadZipFile({ buffer, contestId })
    await this.sendPhotoDownloadUrlEmail({
      contestReference,
      zipFilePath
    })
    await this.photoDownloadRequestRepository.updatePhotoDownloadRequest({
      authId: snapshot.id,
      contestReference,
      zipFilePath
    })
  }

  // コンテストの写真を一括ダウンロードし、zipで圧縮する
  private async createZipFile(contestId: string): Promise<Buffer> {
    const jsZip = new JSZip()
    const files = await this.bucket.getFiles({
      prefix: `contests/${contestId}/photos`
    })
    const filesContent = await Promise.all(
      files[0].map((file) => file.download())
    )
    filesContent.forEach((content, i) => {
      jsZip.file(files[0][i].name, content[0])
    })
    return await jsZip.generateAsync<'nodebuffer'>({ type: 'nodebuffer' })
  }

  // コンテストの写真を一括ダウンロードし、zipで圧縮する
  private async uploadZipFile({
    buffer,
    contestId
  }: {
    buffer: Buffer
    contestId: string
  }): Promise<string> {
    const zipFileName = `${ulid()}.zip`
    const tempFilePath = path.join(tmpdir(), zipFileName)
    await fs.promises.writeFile(tempFilePath, buffer)
    const destinationPath = `contests/${contestId}/photos/${zipFileName}`
    await this.bucket.upload(tempFilePath, { destination: destinationPath })
    unlinkSync(tempFilePath)
    return destinationPath
  }

  private async sendPhotoDownloadUrlEmail({
    contestReference,
    zipFilePath
  }: {
    contestReference: DocumentReference
    zipFilePath: string
  }) {
    const contest = (await contestReference.get()).data() as IBusinessContest
    const encodedPath = encodeURIComponent(zipFilePath)
    await this.emailService.sendPhotoDownloadUrl({
      authId: contest.publisher.userReference.id,
      contestTitle: contest.contestTitle,
      zipFileUrl: `https://firebasestorage.googleapis.com/v0/b/${this.bucket.name}/o/${encodedPath}?alt=media`
    })
  }
}
