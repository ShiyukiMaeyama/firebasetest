import dayjs from 'dayjs'
import * as admin from 'firebase-admin'
import { IBusinessContest } from '../shared-camecon/interfaces/contest'
import { IBusinessUser } from '../shared-camecon/interfaces/user'
import { toDateFromTimestamp } from '../firebaseConstant'
import * as FirestoreKey from '../firestoreKeys'
import { IFollower } from '../shared-camecon/interfaces/follower'

export default class BusinessUserRepository {
  private readonly collection: FirebaseFirestore.CollectionReference

  constructor(firestore: FirebaseFirestore.Firestore) {
    this.collection = firestore.collection(FirestoreKey.BusinessUsers)
  }

  getBusinessUsersDocument(
    authId: string
  ): FirebaseFirestore.DocumentReference {
    return this.collection.doc(authId)
  }

  async fetchAllPublishedContests(): Promise<IBusinessContest[]> {
    const snapshot = await this.collection
      .where('contestStatus', '==', 'published')
      .get()
    return snapshot.docs.map((doc) => doc.data() as IBusinessContest)
  }

  async getBusinessUserByUserId(userId: string): Promise<IBusinessUser | null> {
    const snapshot = await this.collection
      .where('userId', '==', userId)
      .limit(1)
      .get()
    if (snapshot.empty) {
      return null
    }
    return snapshot.docs[0].data() as IBusinessUser
  }

  async getBusinessUserByAuthId(authId: string): Promise<IBusinessUser | null> {
    const snapshot = await this.getBusinessUsersDocument(authId).get()
    return snapshot.exists ? (snapshot.data() as IBusinessUser) : null
  }

  async createBusinessUser({
    authId,
    ticketCount
  }: {
    authId: string
    ticketCount: number
  }): Promise<void> {
    const businessUserData: IBusinessUser = {
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      authId: authId,
      userId: '',
      profile: '',
      userImageInfo: null,
      username: '',
      website: '',
      twitterId: '',
      facebookId: '',
      instagramId: '',
      ticketCount
    }
    await this.collection.doc(authId).set(businessUserData)
  }

  /// チケット枚数更新
  async giveTicket({
    authId,
    ticketCount,
    snapshotCreateTime
  }: {
    authId: string
    ticketCount: number
    snapshotCreateTime?: FirebaseFirestore.Timestamp
  }) {
    if (!(await this.canUpdate(authId, snapshotCreateTime))) {
      console.warn('already execute!')
      return
    }
    await this.getBusinessUsersDocument(authId).update({
      updatedAt: snapshotCreateTime,
      ticketCount: admin.firestore.FieldValue.increment(ticketCount)
    })
  }

  /**
   * コンテスト期間に応じたチケットを消費
   * @param transaction
   * @param userReference
   * @param startTimestamp
   * @param endTimestamp
   */
  async useTicket(
    transaction: FirebaseFirestore.Transaction,
    userReference: FirebaseFirestore.DocumentReference,
    startTimestamp: FirestoreTimestamp,
    endTimestamp: FirestoreTimestamp
  ) {
    const useTicketCount = this.ticketCount(
      toDateFromTimestamp(startTimestamp),
      toDateFromTimestamp(endTimestamp)
    )
    transaction.update(userReference, {
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      ticketCount: admin.firestore.FieldValue.increment(-useTicketCount)
    })
  }

  /**
   * チケットを戻す
   * @param transaction
   * @param userReference
   * @param startTimestamp
   * @param endTimestamp
   */
  async restoreTicket(
    transaction: FirebaseFirestore.Transaction,
    userReference: FirebaseFirestore.DocumentReference,
    startTimestamp: FirestoreTimestamp,
    endTimestamp: FirestoreTimestamp
  ) {
    const ticketCount = this.ticketCount(
      toDateFromTimestamp(startTimestamp),
      toDateFromTimestamp(endTimestamp)
    )
    transaction.update(userReference, {
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      ticketCount: admin.firestore.FieldValue.increment(ticketCount)
    })
  }

  // 更新予定の時刻と比較して更新済みだと更新しない
  async canUpdate(
    authId: string,
    snapshotCreateTime?: FirebaseFirestore.Timestamp
  ): Promise<boolean> {
    if (!snapshotCreateTime) {
      throw new Error('no snapshot create time')
    }
    const businessUser = await this.getBusinessUserByAuthId(authId)
    if (!businessUser) {
      return false
    }
    const userUpdatedDate = toDateFromTimestamp(businessUser.updatedAt)
    const createdDate = toDateFromTimestamp(snapshotCreateTime)
    return userUpdatedDate.getTime() < createdDate.getTime()
  }

  async fetchBusinessUserFollowers(
    businessUserReference: FirestoreDocumentReference
  ): Promise<IFollower[]> {
    const snapshot = await businessUserReference
      .collection(FirestoreKey.Followers)
      .get()
    return snapshot.docs.map((doc) => doc.data() as IFollower)
  }

  async incrementFollowerCount({
    businessUserAuthId,
    incrementValue
  }: {
    businessUserAuthId: string
    incrementValue: number
  }): Promise<void> {
    await this.collection.doc(businessUserAuthId).update({
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      followerCount: admin.firestore.FieldValue.increment(incrementValue)
    })
  }

  addUnreadMessageIdInBatch({
    batch,
    authId,
    unreadMessageId
  }: {
    batch: FirebaseFirestore.WriteBatch
    authId: string
    unreadMessageId: string
  }) {
    batch.update(this.collection.doc(authId), {
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      unreadMessageIds: admin.firestore.FieldValue.arrayUnion(unreadMessageId)
    })
  }

  private dayCount(startDate?: Date, endDate?: Date): number {
    if (!startDate || !endDate) {
      return 0
    }
    return dayjs(endDate).diff(startDate, 'day')
  }

  private ticketCount(startDate?: Date, endDate?: Date): number {
    const daysPerTicket = 30
    return Math.ceil(this.dayCount(startDate, endDate) / daysPerTicket)
  }
}
