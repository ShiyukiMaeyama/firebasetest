import * as FirestoreKey from '../firestoreKeys'
import { IPhoto } from '../shared-camecon/interfaces/photo'
import { IVote } from '../shared-camecon/interfaces/vote'
import { IVotedPhoto } from '../shared-camecon/interfaces/votedPhoto'

export default class VotedPhotosRepository {
  readonly firestore: FirebaseFirestore.Firestore

  constructor(_firestore: FirebaseFirestore.Firestore) {
    this.firestore = _firestore
  }

  getVotedPhotosCollection(
    authId: string
  ): FirebaseFirestore.CollectionReference {
    return this.firestore
      .collection(FirestoreKey.Users)
      .doc(authId)
      .collection(FirestoreKey.VotedPhotos)
  }

  getVotedPhotosDocument(authId: string, photoId: string) {
    return this.getVotedPhotosCollection(authId).doc(photoId)
  }

  addVotedPhotoInBatch(payload: {
    batch: FirebaseFirestore.WriteBatch
    userAuthId: string
    photoId: string
    photoData: IPhoto
    voteData: IVote
  }): void {
    const votedPhotoData: IVotedPhoto = {
      createdAt: payload.voteData.createdAt,
      photo: payload.photoData
    }
    payload.batch.set(
      this.getVotedPhotosDocument(payload.userAuthId, payload.photoId),
      votedPhotoData
    )
  }
}
