import * as admin from 'firebase-admin'
import * as FirestoreKey from '../../firestoreKeys'
import moment from 'moment-timezone'
import { IUser } from '../../shared-camecon/interfaces/user'
import { commitInfiniteBatch } from '../../utils/batchUtils'
import { dayjs } from '../../utils/dayjs'
import { IPhoto } from '../../shared-camecon/interfaces/photo'
import { firestore } from 'firebase-admin'
import WriteBatch = firestore.WriteBatch

moment.tz.setDefault('Asia/Tokyo')

export class UserRepository {
  private firestore: FirebaseFirestore.Firestore
  private usersCollection: FirebaseFirestore.CollectionReference

  constructor(firestore: FirebaseFirestore.Firestore) {
    this.firestore = firestore
    this.usersCollection = firestore.collection(FirestoreKey.Users)
  }

  getUserDocumentReferenceById(
    authId: string
  ): FirebaseFirestore.DocumentReference {
    return this.usersCollection.doc(authId)
  }

  decrementVoteCountInBatch(
    batch: FirebaseFirestore.WriteBatch,
    userDocumentReference: FirebaseFirestore.DocumentReference
  ): void {
    batch.update(userDocumentReference, {
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      voteCount: admin.firestore.FieldValue.increment(-1)
    })
  }

  increaseVoteCountInBatch(payload: {
    batch: FirebaseFirestore.WriteBatch
    userDocumentReference: FirebaseFirestore.DocumentReference
    voteCount: number
  }) {
    payload.batch.update(payload.userDocumentReference, {
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      voteCount: admin.firestore.FieldValue.increment(payload.voteCount)
    })
  }

  async increaseVoteCount({
    authId,
    voteCount
  }: {
    authId: string
    voteCount: number
  }) {
    await this.usersCollection.doc(authId).update({
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      voteCount: admin.firestore.FieldValue.increment(voteCount)
    })
  }

  giveLoginBonusInBatch(payload: {
    batch: FirebaseFirestore.WriteBatch
    userDocumentReference: FirebaseFirestore.DocumentReference
    consecutiveLoginDays: number
    loginBonusVoteCount: number
  }) {
    payload.batch.update(payload.userDocumentReference, {
      voteCount: admin.firestore.FieldValue.increment(
        payload.loginBonusVoteCount
      ),
      lastLoginAt: admin.firestore.FieldValue.serverTimestamp(),
      consecutiveLoginDays: payload.consecutiveLoginDays
    })
  }

  async getUserByAuthId(authId: string): Promise<IUser | null> {
    const snapshot = await this.getUserDocumentReferenceById(authId).get()
    if (!snapshot.exists) {
      return null
    }
    return snapshot.data() as IUser
  }

  // userIdからユーザを検索
  async getUserByUserId(userId: string): Promise<IUser | null> {
    const snapshot = await this.usersCollection
      .where('userId', '==', userId)
      .get()
    if (snapshot.empty) {
      return null
    }
    const user = snapshot.docs[0].data() as IUser
    return user
  }

  async fetchAllUsers(): Promise<IUser[]> {
    const snapshot = await this.usersCollection.get()
    return snapshot.docs.map((doc) => doc.data() as IUser)
  }

  async addUserDeletedAt(authId: string): Promise<void> {
    await this.getUserDocumentReferenceById(authId).update({
      deletedAt: admin.firestore.FieldValue.serverTimestamp()
    })
  }

  async updateUserRank({
    rankingUserCount
  }: {
    rankingUserCount: number
  }): Promise<void> {
    // まずはrankが設定されているユーザーをリセット
    const rankedUsersSnapshot = await this.usersCollection
      .orderBy('rank', 'asc')
      .get()
    const removeRankBatchOperations = rankedUsersSnapshot.docs.map(
      (doc) => (batch: FirebaseFirestore.WriteBatch) => {
        batch.update(doc.ref, {
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          rank: admin.firestore.FieldValue.delete()
        })
      }
    )
    await commitInfiniteBatch(this.firestore, removeRankBatchOperations)

    // １週間以内でログインしたユーザーを取得（退会者とフォロワーがいないユーザーをを除く）
    const lastWeekDate = moment().subtract(1, 'week').toDate()
    const recentlyLoggedInUsersSnapshot = await this.usersCollection
      .where('lastLoginAt', '>', lastWeekDate)
      .get()
    const recentlyLoggedInUsers = recentlyLoggedInUsersSnapshot.docs.map(
      (doc) => {
        return {
          ref: doc.ref,
          data: doc.data() as IUser
        }
      }
    )
    const validUsers = recentlyLoggedInUsers.filter((user) => {
      const isDeletedUser = !!user.data.deletedAt
      const hasFollower = !!user.data.followerCount
      return !isDeletedUser && hasFollower
    })

    // フォロワーが多い順でソートし、 rankingUserCountの数まで削る
    const sortedUsers = validUsers
      .sort((a, b) => {
        const userAFollowerCount = a.data.followerCount || 0
        const userBFollowerCount = b.data.followerCount || 0
        return userBFollowerCount - userAFollowerCount
      })
      .splice(0, rankingUserCount)

    // user.rank値を更新する
    const setupRankBatchOperations = sortedUsers.map(
      (user, index) => (batch: FirebaseFirestore.WriteBatch) => {
        batch.update(user.ref, {
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          rank: index + 1
        })
      }
    )
    await commitInfiniteBatch(this.firestore, setupRankBatchOperations)
  }

  /** 休眠ユーザーを取得
   * 今まで休眠ユーザーに通知を送ったことがない場合、制限なく1週間以上ログインしていないユーザーを全員取得
   * 休眠ユーザーに通知を送ったことがある場合、最後のログインが1週間〜1ヶ月前のユーザーしか取得しない
   * （lastInactiveNotifiedAtはクエリーに含められなくて、こっちでフィルターをかけないといけないので）
   * */
  async fetchInactiveUsers(): Promise<IUser[]> {
    const lastWeekDate = dayjs()
      .tz()
      .startOf('day')
      .subtract(1, 'week')
      .toDate()
    const lastMonthDate = dayjs()
      .tz()
      .startOf('day')
      .subtract(1, 'month')
      .toDate()
    const hasInactiveUsers = await this.hasInactiveUsers()
    const snapshot = hasInactiveUsers
      ? await this.usersCollection
          .where('lastLoginAt', '<=', lastWeekDate)
          .where('lastLoginAt', '>=', lastMonthDate)
          .get()
      : await this.usersCollection
          .where('lastLoginAt', '<=', lastWeekDate)
          .get()
    return snapshot.docs
      .map((doc) => doc.data() as IUser)
      .filter((user) => !!user.authId)
      .filter((user) => !user.lastInactiveNotifiedAt)
  }

  async addUserLastInactiveNotifiedAt(users: IUser[]) {
    const batchOperations = users.map(
      (user) => (batch: FirebaseFirestore.WriteBatch) => {
        batch.update(this.getUserDocumentReferenceById(user.authId), {
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          lastInactiveNotifiedAt: admin.firestore.FieldValue.serverTimestamp()
        })
      }
    )
    await commitInfiniteBatch(this.firestore, batchOperations, 150)
  }

  async updateUserPostedPhotoStatistics({
    photo,
    incrementValue
  }: {
    photo: IPhoto
    incrementValue: number
  }): Promise<void> {
    await this.getUserDocumentReferenceById(photo.authId).update({
      totalPostedPhotoCount:
        admin.firestore.FieldValue.increment(incrementValue),
      ...(photo.contest.contestType === 'official' && {
        officialContestPostedPhotoCount:
          admin.firestore.FieldValue.increment(incrementValue)
      }),
      ...(photo.contest.contestType === 'business' && {
        businessContestPostedPhotoCount:
          admin.firestore.FieldValue.increment(incrementValue)
      }),
      ...(photo.contest.contestType === 'user' && {
        userContestPostedPhotoCount:
          admin.firestore.FieldValue.increment(incrementValue)
      })
    })
  }

  async updateUserAwardsStatistics({
    photo,
    incrementValue
  }: {
    photo: IPhoto
    incrementValue: number
  }): Promise<void> {
    await this.getUserDocumentReferenceById(photo.authId).update({
      totalAwardCount: admin.firestore.FieldValue.increment(incrementValue),
      ...(photo.award === 'gold' && {
        goldAwardCount: admin.firestore.FieldValue.increment(incrementValue)
      }),
      ...(photo.award === 'silver' && {
        silverAwardCount: admin.firestore.FieldValue.increment(incrementValue)
      }),
      ...(photo.award === 'bronze' && {
        bronzeAwardCount: admin.firestore.FieldValue.increment(incrementValue)
      })
    })
  }

  async updateUserVoteStatistics(votedPhoto: IPhoto): Promise<void> {
    await this.getUserDocumentReferenceById(votedPhoto.authId).update({
      totalVotedPhotoCount: admin.firestore.FieldValue.increment(1),
      ...(votedPhoto.contest.contestType === 'official' && {
        officialContestVotedPhotoCount: admin.firestore.FieldValue.increment(1)
      }),
      ...(votedPhoto.contest.contestType === 'business' && {
        businessContestVotedPhotoCount: admin.firestore.FieldValue.increment(1)
      }),
      ...(votedPhoto.contest.contestType === 'user' && {
        userContestVotedPhotoCount: admin.firestore.FieldValue.increment(1)
      })
    })
  }

  updateUserLikeStatistics(batch: WriteBatch, likedPhoto: IPhoto): void {
    batch.update(this.getUserDocumentReferenceById(likedPhoto.authId), {
      totalLikedPhotoCount: admin.firestore.FieldValue.increment(1),
      ...(likedPhoto.contest.contestType === 'official' && {
        officialContestLikedPhotoCount: admin.firestore.FieldValue.increment(1)
      }),
      ...(likedPhoto.contest.contestType === 'business' && {
        businessContestLikedPhotoCount: admin.firestore.FieldValue.increment(1)
      }),
      ...(likedPhoto.contest.contestType === 'user' && {
        userContestLikedPhotoCount: admin.firestore.FieldValue.increment(1)
      })
    })
  }

  async fetchUserByInviteCode(inviteCode: string): Promise<IUser | null> {
    const snapshot = await this.usersCollection
      .where('selfInviteCode', '==', inviteCode)
      .get()
    return snapshot.empty ? null : (snapshot.docs[0].data() as IUser)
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
    batch.update(this.usersCollection.doc(authId), {
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      unreadMessageIds: admin.firestore.FieldValue.arrayUnion(unreadMessageId)
    })
  }

  // 今まで休眠ユーザーに通知を送ったことがあるかどうかを知るため
  private async hasInactiveUsers(): Promise<boolean> {
    const snapshot = await this.usersCollection
      .where('lastInactiveNotifiedAt', '<', new Date())
      .limit(1)
      .get()
    return !snapshot.empty
  }
}
