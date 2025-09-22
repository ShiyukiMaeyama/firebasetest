import { IFollower } from '../shared-camecon/interfaces/follower'
import * as FirestoreKey from '../firestoreKeys'
import * as admin from 'firebase-admin'
import { IPhoto } from '../shared-camecon/interfaces/photo'
import { IUser } from '../shared-camecon/interfaces/user'
import { commitInfiniteBatch } from '../utils/batchUtils'

export default class FollowersRepository {
  readonly firestore: FirebaseFirestore.Firestore

  constructor(firestore: FirebaseFirestore.Firestore) {
    this.firestore = firestore
  }

  getFollowersCollection(
    authId: string
  ): FirebaseFirestore.CollectionReference {
    return this.firestore
      .collection(FirestoreKey.Users)
      .doc(authId)
      .collection(FirestoreKey.Followers)
  }

  getFollowingsCollection(
    authId: string
  ): FirebaseFirestore.CollectionReference {
    return this.firestore
      .collection(FirestoreKey.Users)
      .doc(authId)
      .collection(FirestoreKey.Followings)
  }

  getFollowersDocument(
    authId: string,
    followerAuthId: string
  ): FirebaseFirestore.DocumentReference {
    return this.getFollowersCollection(authId).doc(followerAuthId)
  }

  getFollowingDocument(
    authId: string,
    followingAuthId: string
  ): FirebaseFirestore.DocumentReference {
    return this.getFollowingsCollection(authId).doc(followingAuthId)
  }

  getFollowerCollectionGroup(): FirebaseFirestore.Query {
    return this.firestore.collectionGroup(FirestoreKey.Followers)
  }

  async fetchUserFollowers(authId: string): Promise<IFollower[]> {
    const snapshot = await this.getFollowersCollection(authId).get()
    return snapshot.docs.map((doc) => doc.data() as IFollower)
  }

  /**
   * フォローしたユーザーのTimelineでフォローされたユーザーの写真が表示されるように、
   * フォローされたユーザーの写真の followersAuthIds を更新する。(３枚だけ)
   **/
  async addFollowerAuthIdToLastPhotos({
    followerAuthId,
    followedAuthId
  }: {
    followerAuthId: string
    followedAuthId: string
  }): Promise<void> {
    const photoCount = 3
    const snapshot = await this.firestore
      .collectionGroup(FirestoreKey.Photos)
      .where('authId', '==', followedAuthId)
      .orderBy('createdAt', 'desc')
      .limit(photoCount)
      .get()

    const photosWithRef = snapshot.docs.map((doc) => {
      return {
        ref: doc.ref,
        photo: doc.data() as IPhoto
      }
    })

    const photoRefsToUpdate = photosWithRef
      .filter(
        (photoWithRef) =>
          !photoWithRef.photo.followersAuthIds?.includes(followerAuthId)
      )
      .map((photoWithRef) => photoWithRef.ref)

    if (!photoRefsToUpdate.length) {
      // すでにauthIdがfollowersAuthIdsに含まれている場合はもう一回追加しない
      return
    }

    const batch = this.firestore.batch()
    photoRefsToUpdate.forEach((ref) => {
      batch.update(ref, {
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        followersAuthIds: admin.firestore.FieldValue.arrayUnion(followerAuthId)
      })
    })
    await batch.commit()
  }

  async updateFollowersFields(user: IUser): Promise<void> {
    const userReference = this.firestore
      .collection(FirestoreKey.Users)
      .doc(user.authId)
    const snapshot = await this.getFollowerCollectionGroup()
      .where('userReference', '==', userReference)
      .get()
    const batchOperations = snapshot.docs.map((doc) => {
      return (batch: FirebaseFirestore.WriteBatch) => {
        batch.update(doc.ref, {
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          authId: user.authId,
          userId: user.userId,
          username: user.username
        })
      }
    })
    await commitInfiniteBatch(this.firestore, batchOperations)
  }

  // 全ての写真の中から、followersAuthIdsに authId が含められてる場合、それを削除する
  async deletePhotoFollowerAuthId(authId: string): Promise<void> {
    const snapshot = await this.firestore
      .collectionGroup(FirestoreKey.Photos)
      .where('followersAuthIds', 'array-contains', authId)
      .get()

    const batchOperations = snapshot.docs.map(
      (doc) => (batch: FirebaseFirestore.WriteBatch) => {
        batch.update(doc.ref, {
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          followersAuthIds: admin.firestore.FieldValue.arrayRemove(authId)
        })
      }
    )

    await commitInfiniteBatch(this.firestore, batchOperations, 150)
  }

  async followUser({
    followerAuthId,
    followedAuthId
  }: {
    followerAuthId: string
    followedAuthId: string
  }) {
    const batch = this.firestore.batch()
    batch.set(this.getFollowersDocument(followedAuthId, followerAuthId), {
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      userReference: this.firestore.doc(
        `${FirestoreKey.Users}/${followerAuthId}`
      )
    })
    batch.set(this.getFollowingDocument(followerAuthId, followedAuthId), {
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      userReference: this.firestore.doc(
        `${FirestoreKey.Users}/${followedAuthId}`
      )
    })
    await batch.commit()
  }
}
