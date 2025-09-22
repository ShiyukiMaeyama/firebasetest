export interface PhotoDownloadRequestV2Dto {
  requestId: string
  contestId: string
  photoIds: string[]
  status: 'pending' | 'sent'
  requestedAt: Date | null
  zipFilePath: string | null
  emailSentAt: Date | null
}

export class PhotoDownloadRequestV2 {
  private constructor(
    readonly requestId: string,
    readonly contestId: string,
    readonly photoIds: string[],
    private readonly _status: 'pending' | 'sent' = 'pending',
    private readonly _requestedAt: Date | null = null,
    private readonly _zipFilePath: string | null = null,
    private readonly _emailSentAt: Date | null = null
  ) {
    if (this.photoIds.length === 0) {
      throw new Error('Photo IDs must not be empty.')
    }
  }

  static reconstruct(dto: PhotoDownloadRequestV2Dto): PhotoDownloadRequestV2 {
    return new PhotoDownloadRequestV2(
      dto.requestId,
      dto.contestId,
      dto.photoIds,
      dto.status,
      dto.requestedAt,
      dto.zipFilePath,
      dto.emailSentAt
    )
  }

  equals(other: PhotoDownloadRequestV2): boolean {
    return this.requestId === other.requestId
  }

  emailSent(zipFilePath: string): PhotoDownloadRequestV2 {
    return new PhotoDownloadRequestV2(
      this.requestId,
      this.contestId,
      this.photoIds,
      'sent',
      this._requestedAt,
      zipFilePath,
      new Date()
    )
  }

  get dto(): PhotoDownloadRequestV2Dto {
    return {
      requestId: this.requestId,
      contestId: this.contestId,
      photoIds: this.photoIds,
      status: this._status,
      requestedAt: this._requestedAt,
      zipFilePath: this._zipFilePath,
      emailSentAt: this._emailSentAt
    }
  }
}
