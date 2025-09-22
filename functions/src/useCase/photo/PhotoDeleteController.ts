import admin from 'firebase-admin'
import { IPhoto } from '../../shared-camecon/interfaces/photo'
import { UserRepository } from '../user/UserRepository'
import TagRepository from '../../repository/tagRepository'
import { IMeilisearchRepository } from '../../repository/meilisearchRepository'
import { logError } from '../../utils/errorLogger'

export class PhotoDeleteController {
  private readonly storage: admin.storage.Storage
  private readonly userRepository: UserRepository
  private readonly tagRepository: TagRepository
  private readonly meilisearchRepository?: IMeilisearchRepository

  constructor({
    storage,
    userRepository,
    tagRepository,
    meilisearchRepository
  }: {
    storage: admin.storage.Storage
    userRepository: UserRepository
    tagRepository: TagRepository
    meilisearchRepository?: IMeilisearchRepository
  }) {
    this.storage = storage
    this.userRepository = userRepository
    this.tagRepository = tagRepository
    this.meilisearchRepository = meilisearchRepository
  }

  async onPhotoDeleted(snapshot: FirebaseFirestore.DocumentSnapshot) {
    const photo = snapshot.data() as IPhoto
    const contestReference = snapshot.ref.parent.parent

    // ユーザーが投稿した写真の枚数を decrement する
    await this.userRepository.updateUserPostedPhotoStatistics({
      photo,
      incrementValue: -1
    })

    if (photo.award) {
      // 投稿者ユーザーのアワードの数値を decrement する
      await this.userRepository.updateUserAwardsStatistics({
        photo,
        incrementValue: -1
      })
    }

    // コンテストの投稿枚数を decrement する
    if (contestReference) {
      await contestReference.update({
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        postedPhotosCount: admin.firestore.FieldValue.increment(-1)
      })
    }
    // Photoに紐づいてるstorageの画像も削除する
    await this.deleteStoragePhoto(photo)
    // 検索用タグコレクションの該当するタグのカウントを下げる
    const batch = snapshot.ref.firestore.batch()
    for (const tag of photo.tags || []) {
      this.tagRepository.decreaseCountInBatch(batch, tag)
    }
    await batch.commit()

    // Meilisearch のインデックスからドキュメントを削除する
    await this.meilisearchRepository
      ?.deletePhoto(snapshot.id)
      .catch((error) => {
        logError(error)
      })
  }

  private async deleteStoragePhoto(photo: IPhoto) {
    const bucket = this.storage.bucket()
    await bucket.file(photo.photoImageInfo.path).delete()
  }
}
