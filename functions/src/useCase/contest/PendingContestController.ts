import sendGrid from '@sendgrid/mail'
import moment from 'moment-timezone'
import admin from 'firebase-admin'
import { config } from 'firebase-functions'
import { ContestRepository } from './ContestRepository'
import { ImageBuilder } from '../../utils/ImageBuilder'
import SlackNotificator from '../../utils/SlackNotificator'
import { allowedAuthIds } from '../../utils/AllowedAuthIds'
import { NotificationRepository } from '../notification/NotificationRepository'
import { UserRepository } from '../user/UserRepository'
import { IPendingContest } from '../../shared-camecon/interfaces/contest'
import IMessagingService from '../notification/MessagingService'
import { FirebaseConfig } from '../../@types/firebaseConfig'

/**
 * 承認の場合、削除してUserContestを作成してPendingContestを削除する
 * TODO: 承認・却下された時にメールを送信
 */
export default class PendingContestController {
  private notificator = new SlackNotificator({
    firebaseConfig: config() as FirebaseConfig
  })
  private readonly reference: FirebaseFirestore.DocumentReference
  private readonly firestore: FirebaseFirestore.Firestore
  private readonly auth: admin.auth.BaseAuth
  private readonly projectId: string
  private readonly messagingService?: IMessagingService
  private readonly firebaseConfig: FirebaseConfig

  constructor(
    reference: FirebaseFirestore.DocumentReference,
    _auth: admin.auth.BaseAuth,
    projectId: string,
    messagingService?: IMessagingService
  ) {
    this.reference = reference
    this.firestore = reference.firestore
    this.firebaseConfig = config() as FirebaseConfig
    this.auth = _auth
    this.projectId = projectId
    this.messagingService = messagingService
    sendGrid.setApiKey(this.firebaseConfig.sendgrid.key)
  }

  async onUpdate(
    beforePendingContest: IPendingContest,
    afterPendingContest: IPendingContest
  ) {
    try {
      const contestRepository = new ContestRepository(this.firestore)
      const notificationRepository = new NotificationRepository(this.firestore)
      const userRepository = new UserRepository(this.firestore)
      const voteCountReward = 20
      if (this.hasBeenApproved(beforePendingContest, afterPendingContest)) {
        const batch = this.firestore.batch()
        const userContestDocument = contestRepository.createUserContest(
          batch,
          afterPendingContest
        )
        contestRepository.deletePendingContest(batch, this.reference)
        notificationRepository.createContestVerifiedNotificationInBatch({
          batch,
          authId: afterPendingContest.publisher.userReference.id,
          verifiedContest: {
            contestReference: userContestDocument,
            contestTitle: afterPendingContest.contestTitle,
            contestImageInfo: afterPendingContest.contestImageInfo
          }
        })
        userRepository.increaseVoteCountInBatch({
          batch,
          userDocumentReference: afterPendingContest.publisher.userReference,
          voteCount: voteCountReward
        })
        await batch.commit()
        await this.sendContestReviewEmail(afterPendingContest)
        await this.messagingService?.sendUserContestApprovedMessage({
          contestReference: userContestDocument,
          contestTitle: afterPendingContest.contestTitle,
          contestImagePath: afterPendingContest.contestImageInfo.path,
          publisher: afterPendingContest.publisher
        })
        return
      }
      if (this.hasBeenRejected(beforePendingContest, afterPendingContest)) {
        await this.sendContestReviewEmail(afterPendingContest)
        await this.messagingService?.sendUserContestRejectedMessage({
          contestTitle: afterPendingContest.contestTitle,
          contestImagePath: afterPendingContest.contestImageInfo.path,
          publisher: afterPendingContest.publisher
        })
        return
      }
      // 再度ユーザからコンテストが更新されたらもう一回通知して運営に見てもらう
      if (this.hasBeenPending(beforePendingContest, afterPendingContest)) {
        await this.notificator.sendPendingContest(afterPendingContest)
        return
      }
    } catch (error) {
      console.error(error)
    }
  }

  private hasBeenPending(
    before: IPendingContest,
    after: IPendingContest
  ): boolean {
    return (
      before.publishStatus === 'rejected' && after.publishStatus === 'pending'
    )
  }

  private hasBeenApproved(
    before: IPendingContest,
    after: IPendingContest
  ): boolean {
    return (
      before.publishStatus === 'pending' && after.publishStatus === 'approved'
    )
  }

  private hasBeenRejected(
    before: IPendingContest,
    after: IPendingContest
  ): boolean {
    return (
      before.publishStatus === 'pending' && after.publishStatus === 'rejected'
    )
  }

  async sendContestReviewEmail(pendingContest: IPendingContest) {
    const publisherAuthId = pendingContest.publisher.userReference.id
    if (
      this.projectId !== 'camecon-product' &&
      !allowedAuthIds.includes(publisherAuthId)
    ) {
      // Prodじゃない場合はメールを送信しない
      console.warn('This is development environment, no email will be sent')
      return
    }

    const user = await this.auth.getUser(publisherAuthId)
    if (!user.email) {
      // 基本的にありえないけど
      throw new Error('No email address for this user')
    }

    const dateFormat = 'YYYY/MM/DD'
    const contestStartDate = moment(
      (pendingContest.startDate as admin.firestore.Timestamp).toDate()
    ).format(dateFormat)
    const contestEndDate = moment(
      (pendingContest.endDate as admin.firestore.Timestamp).toDate()
    ).format(dateFormat)
    const email = {
      to: user.email,
      from: {
        email: 'noreply@camecon.me',
        name: 'Camecon'
      },
      asm: {
        groupId: Number(
          this.firebaseConfig.sendgrid.unsubscribeGroupId.contestReview
        )
      },
      templateId: this.firebaseConfig.sendgrid.templates.contestReview,
      dynamic_template_data: {
        contest_photo_url: new ImageBuilder(
          pendingContest.contestImageInfo.path
        ).getMediumThumbnailUrl(),
        contest_title: pendingContest.contestTitle,
        contest_schedule: `${contestStartDate} - ${contestEndDate}`,
        is_rejected: pendingContest.publishStatus === 'rejected',
        rejection_reason: pendingContest.rejectionReason
      }
    }
    await sendGrid.send(email)
  }
}
