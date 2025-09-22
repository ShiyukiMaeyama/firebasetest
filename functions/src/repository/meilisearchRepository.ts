import { getMeilisearchIndexes, MeilisearchIndexes } from '../utils/meilisearch'
import { IPhoto } from '../shared-camecon/interfaces/photo'

export interface IMeilisearchRepository {
  addPhoto(photoId: string, photoPath: string, photo: IPhoto): Promise<void>
  updatePhoto(photoId: string, photo: IPhoto): Promise<void>
  deletePhoto(photoId: string): Promise<void>
}

export class MeilisearchRepository implements IMeilisearchRepository {
  constructor(private indexes: MeilisearchIndexes = getMeilisearchIndexes()) {}

  async addPhoto(
    photoId: string,
    photoPath: string,
    photo: IPhoto
  ): Promise<void> {
    await this.indexes.photo.addDocuments([
      {
        _firestore_id: photoId,
        _firestore_path: photoPath,
        ...photo
      }
    ])
  }

  async updatePhoto(photoId: string, photo: Partial<IPhoto>): Promise<void> {
    await this.indexes.photo.updateDocuments([
      {
        _firestore_id: photoId,
        ...photo
      }
    ])
  }

  async deletePhoto(photoId: string): Promise<void> {
    await this.indexes.photo.deleteDocument(photoId)
  }
}
