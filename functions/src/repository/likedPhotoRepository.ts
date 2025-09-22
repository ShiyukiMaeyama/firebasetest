import * as FirestoreKey from '../firestoreKeys'
import { IPhoto } from '../shared-camecon/interfaces/photo'
import { IVotedPhoto } from '../shared-camecon/interfaces/votedPhoto'
import { ILike } from '../shared-camecon/interfaces/like'

export default class LikedPhotoRepository {
  readonly firestore: FirebaseFirestore.Firestore

  constructor(_firestore: FirebaseFirestore.Firestore) {
    this.firestore = _firestore
  }

  getLikedPhotosCollection(
    authId: string
  ): FirebaseFirestore.CollectionReference {
    return this.firestore
      .collection(FirestoreKey.Users)
      .doc(authId)
      .collection(FirestoreKey.LikedPhotos)
  }

  getLikedPhotosDocument(authId: string, photoId: string) {
    return this.getLikedPhotosCollection(authId).doc(photoId)
  }

  addLikedPhotoInBatch({
    batch,
    photoId,
    photo,
    likeData
  }: {
    batch: FirebaseFirestore.WriteBatch
    photoId: string
    photo: IPhoto
    likeData: ILike
  }): void {
    const votedPhotoData: IVotedPhoto = {
      createdAt: likeData.createdAt,
      photo
    }
    batch.set(
      this.getLikedPhotosDocument(likeData.authId, photoId),
      votedPhotoData
    )
  }
}
