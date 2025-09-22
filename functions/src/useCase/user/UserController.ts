import { UserRepository } from './UserRepository'
import moment from 'moment-timezone'
import admin from 'firebase-admin'
import { HttpsError } from 'firebase-functions/lib/providers/https'
import { NotificationRepository } from '../notification/NotificationRepository'
import { IUser } from '../../shared-camecon/interfaces/user'
import { auth, toDateFromTimestamp } from '../../firebaseConstant'
import { CommentRepository } from '../comment/CommentRepository'
import UserPhotoRepository from '../../repository/userPhotoRepository'
import { MessagingService } from '../notification/MessagingService'
import { EmailService } from '../notification/EmailService'
import FollowersRepository from '../../repository/followersRepository'
import { ContestParticipantRepository } from '../../repository/contestParticipantRepository'

moment.tz.setDefault('Asia/Tokyo')

export class UserController {
  private firestore: FirebaseFirestore.Firestore

  constructor(_firestore: FirebaseFirestore.Firestore) {
    this.firestore = _firestore
  }

  /**
   * 最後のログインボーナスから24時間すぎた場合、userのvoteCountをインクリメント
   */
  async onLoginBonusFunctionTriggered(authId: string): Promise<string> {
    try {
      const dateFormat = 'YYYY-MM-DD HH:mm'
      const userRepository = new UserRepository(this.firestore)
      const notificationRepository = new NotificationRepository(this.firestore)
      const userSnapshot = await userRepository
        .getUserDocumentReferenceById(authId)
        .get()

      if (!userSnapshot.exists) {
        throw new HttpsError('not-found', 'User not found')
      }

      const user = userSnapshot.data() as IUser

      // 24時間すぎていないのに呼ばれた場合（client側でそうならないようにしてる）
      if (!this.needsLoginBonus(user)) {
        return moment(toDateFromTimestamp(user.lastLoginAt)).format(dateFormat)
      }

      const maxLoginBonus = 5
      const consecutiveLoginDays = this.getConsecutiveLoginDays(user)
      const loginBonusVoteCount = Math.min(consecutiveLoginDays, maxLoginBonus)

      const batch = this.firestore.batch()
      userRepository.giveLoginBonusInBatch({
        batch,
        userDocumentReference: userSnapshot.ref,
        consecutiveLoginDays,
        loginBonusVoteCount
      })
      notificationRepository.createLoginBonusNotificationInBatch({
        batch,
        authId: user.authId,
        loginBonusVoteCount
      })

      await batch.commit()
      return moment().format(dateFormat)
    } catch (error) {
      throw new HttpsError('internal', error)
    }
  }

  // ユーザーが作成されたときに、招待コードを入力した場合対象ユーザーのフォローをし、チケットを与える
  async onUserCreated({ snapshot }: { snapshot: FirestoreDocumentSnapshot }) {
    const referralRewardVoteCount = 20
    const user = snapshot.data() as IUser
    const userRepository = new UserRepository(this.firestore)
    const followRepository = new FollowersRepository(this.firestore)
    const notificationRepository = new NotificationRepository(this.firestore)

    if (!user.referredInviteCode) {
      return
    }

    const referralUser = await userRepository.fetchUserByInviteCode(
      user.referredInviteCode
    )
    if (!referralUser) {
      return
    }

    // 招待されたユーザーが招待したユーザーをフォローするようにする
    await followRepository.followUser({
      followerAuthId: user.authId,
      followedAuthId: referralUser.authId
    })

    // 招待したユーザーに通知を送る
    await notificationRepository.createReferralNotification(referralUser.authId)

    // 招待したユーザーにチケットを付与
    await userRepository.increaseVoteCount({
      authId: referralUser.authId,
      voteCount: referralRewardVoteCount
    })
  }

  // ユーザーがFirebase Authenticationから削除された時に呼ばれる
  async onUserDeleted(authId: string) {
    const userRepository = new UserRepository(this.firestore)
    const commentRepository = new CommentRepository(this.firestore)
    const userPhotoRepository = new UserPhotoRepository(this.firestore)

    await userRepository.addUserDeletedAt(authId)
    await userPhotoRepository.addUserPhotosDeletedAt(authId)
    await commentRepository.removeUserComments(
      userRepository.getUserDocumentReferenceById(authId)
    )
  }

  // 休眠ユーザーにメールとプッシュ通知を送信する
  async notifyInactiveUsers() {
    const userRepository = new UserRepository(this.firestore)
    const messagingService = new MessagingService()
    const emailService = new EmailService(auth)
    const inactiveUsers = await userRepository.fetchInactiveUsers()
    await messagingService.sendInactiveUsersMessage({ users: inactiveUsers })
    await emailService.sendInactiveUserEmails({ users: inactiveUsers })
    await userRepository.addUserLastInactiveNotifiedAt(inactiveUsers)
  }

  async onUpdated(previousUser: IUser, newUser: IUser): Promise<void> {
    if (
      previousUser.userId === newUser.userId &&
      previousUser.username === newUser.username
    ) {
      // userId と username の変更がない場合、何もしない
      return
    }

    // followers情報の更新
    await new FollowersRepository(this.firestore).updateFollowersFields(newUser)

    // contestParticipants情報の更新
    await new ContestParticipantRepository(this.firestore, {
      contestReference: null
    }).updateContestParticipantFields(newUser)
  }

  // 最後にもらったボーナスが別の日付なら、ログボが必要
  private needsLoginBonus(user: IUser): boolean {
    const lastLoginAt = user.lastLoginAt as admin.firestore.Timestamp
    return !lastLoginAt || !moment(lastLoginAt.toDate()).isSame(moment(), 'day')
  }

  private getConsecutiveLoginDays(user: IUser): number {
    const lastLoginAt = user.lastLoginAt as admin.firestore.Timestamp
    const yesterday = moment().subtract(1, 'day')
    const isConsecutiveLoginDay = moment(lastLoginAt.toDate()).isSame(
      yesterday,
      'day'
    )
    if (!isConsecutiveLoginDay || !user.consecutiveLoginDays) {
      return 1
    }
    return user.consecutiveLoginDays + 1
  }
}
