import * as admin from 'firebase-admin'
import { IPhoto } from '../../shared-camecon/interfaces/photo'
import * as FirestoreKey from '../../firestoreKeys'
import { ContestRepository } from '../contest/ContestRepository'
import ClarifaiRepository from '../../repository/ClarifaiRepository'
import { ImageBuilder } from '../../utils/ImageBuilder'
import { ClarifaiTag } from '../../shared-camecon/types/clarifaiTag'
import { dayjs } from '../../utils/dayjs'
import {
  BaseEntity,
  getBaseEntity
} from '../../shared-camecon/interfaces/baseEntity'

export class PhotoRepository {
  private isBusiness: boolean

  constructor(isBusiness: boolean = false) {
    this.isBusiness = isBusiness
  }

  async getPhoto(
    firestore: FirebaseFirestore.Firestore,
    contestId: string,
    photoId: string
  ): Promise<IPhoto | null> {
    const reference = this.photoReference(firestore, contestId, photoId)
    return await this.getPhotoFromReference(reference)
  }

  async getPhotoFromContestReference(
    contestReference: FirestoreDocumentReference,
    photoId: string
  ): Promise<IPhoto | null> {
    return await this.getPhotoFromReference(
      contestReference.collection('photos').doc(photoId)
    )
  }

  async getPhotoFromReference(
    reference: FirestoreDocumentReference
  ): Promise<IPhoto | null> {
    const document = await reference.get()
    if (!document.exists) {
      return null
    }
    return document.data() as IPhoto
  }

  getContestReference(
    photoReference: FirestoreDocumentReference
  ): FirestoreDocumentReference {
    return photoReference.parent.parent!
  }

  photoReference(
    firestore: FirebaseFirestore.Firestore,
    contestId: string,
    photoId: string
  ): FirebaseFirestore.DocumentReference {
    return new ContestRepository(firestore, this.isBusiness)
      .contestReference(contestId)
      .collection(FirestoreKey.Photos)
      .doc(photoId)
  }

  async incrementLikeCount(
    photoDocumentReference: FirebaseFirestore.DocumentReference
  ) {
    await photoDocumentReference.update({
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      likeCount: admin.firestore.FieldValue.increment(1)
    })
  }

  async incrementVoteCount(
    photoDocumentReference: FirebaseFirestore.DocumentReference
  ) {
    await photoDocumentReference.update({
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      voteCount: admin.firestore.FieldValue.increment(1)
    })
  }

  incrementVoteCountInBatch(
    batch: FirebaseFirestore.WriteBatch,
    photoDocumentReference: FirebaseFirestore.DocumentReference
  ): void {
    batch.update(photoDocumentReference, {
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      voteCount: admin.firestore.FieldValue.increment(1)
    })
  }

  addFollowersAuthIdsInBatch(
    batch: FirebaseFirestore.WriteBatch,
    photoDocumentReference: FirebaseFirestore.DocumentReference,
    authIds: string[]
  ): void {
    batch.update(photoDocumentReference, {
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      followersAuthIds: authIds
    })
  }

  async fetchAllPhotosAfterDate(
    firestore: FirebaseFirestore.Firestore,
    date: Date
  ): Promise<IPhoto[]> {
    const photoSnapshot = await firestore
      .collectionGroup(FirestoreKey.Photos)
      .where('createdAt', '>=', date)
      .get()

    return photoSnapshot.docs.map((doc) => doc.data() as IPhoto)
  }

  /**
   * 本日の投票されていない写真一覧を取得
   * @param firestore
   */
  async fetchAllNoVotePhotos(
    firestore: FirebaseFirestore.Firestore
  ): Promise<BaseEntity<IPhoto>[]> {
    const startDay = dayjs().startOf('day').toDate()
    const photoSnapshot = await firestore
      .collectionGroup(FirestoreKey.Photos)
      .where('createdAt', '>=', startDay)
      .where('voteCount', '==', 0)
      .get()
    return photoSnapshot.docs.map((doc) => getBaseEntity<IPhoto>(doc))
  }

  async fetchLastPhotosWithRefs(
    firestore: FirebaseFirestore.Firestore,
    limit?: number
  ): Promise<{ ref: FirebaseFirestore.DocumentReference; data: IPhoto }[]> {
    let query = firestore
      .collectionGroup(FirestoreKey.Photos)
      .orderBy('createdAt', 'desc')

    if (!!limit) {
      query = query.limit(limit)
    }

    const snapshot = await query.get()

    return snapshot.docs.map((doc) => {
      return {
        ref: doc.ref,
        data: doc.data() as IPhoto
      }
    })
  }

  async generateTagsForPhoto({
    firestore,
    photoReferencePath
  }: {
    firestore: FirebaseFirestore.Firestore
    photoReferencePath: string
  }): Promise<ClarifaiTag[]> {
    const photoReference = firestore.doc(photoReferencePath)
    const photo = await this.getPhotoFromReference(photoReference)
    if (!photo) {
      throw new Error('No photo found')
    }
    const photoUrl = new ImageBuilder(
      photo.photoImageInfo.path
    ).getFullSizeUrl()
    const tags = await new ClarifaiRepository().fetchPhotoGeneralTags(photoUrl)
    await photoReference.update({
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      tags: tags.length ? tags.map((tag) => tag.name) : null,
      tagScores: tags.length ? tags.map((tag) => tag.score) : null
    })
    return tags
  }

  getPhotoUrlFromReference(
    photoReference: FirestoreDocumentReference,
    photoData: IPhoto
  ): string {
    const photoId = photoReference.id
    const contestId = photoData.contest.contestId

    switch (photoData.contest.contestType) {
      case 'business':
        return `/business-contest/${contestId}/photo/${photoId}`
      case 'official':
        return `/contest/${contestId}/photo/${photoId}`
      case 'user':
        return photoData.contest.contestPublisher
          ? `/user/${photoData.contest.contestPublisher.userId}/contest/${contestId}/photo/${photoId}`
          : ``
      case 'pending':
        return ''
    }
  }
}
