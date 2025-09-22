import { HttpsError } from 'firebase-functions/lib/providers/https'
import { didExecuted } from '../../firebaseConstant'
import BusinessUserRepository from '../../repository/businessUserRepository'
import { IBusinessUser } from '../../shared-camecon/interfaces/user'
import { IBusinessContest } from '../../shared-camecon/interfaces/contest'
import SlackNotificator from '../../utils/SlackNotificator'
import { dayjs } from '../../utils/dayjs'

export default class BusinessContestController {
  private readonly data: IBusinessContest
  private readonly firestore: FirebaseFirestore.Firestore
  private readonly slackNotificator: SlackNotificator
  private readonly executeTime: Date
  private readonly businessUserRepository: BusinessUserRepository
  private readonly contestReference: FirebaseFirestore.DocumentReference

  constructor({
    executeTimestamp,
    ref,
    data,
    slackNotificator
  }: {
    executeTimestamp: string
    ref: FirebaseFirestore.DocumentReference
    data: any
    slackNotificator: SlackNotificator
  }) {
    this.data = data as IBusinessContest
    if (!this.data) {
      throw new HttpsError('invalid-argument', 'no data')
    }
    this.businessUserRepository = new BusinessUserRepository(ref.firestore)
    this.firestore = ref.firestore
    this.slackNotificator = slackNotificator
    this.contestReference = ref
    const executeTime = dayjs(executeTimestamp).toDate()
    if (!executeTime) {
      throw new HttpsError('invalid-argument', 'no createTime')
    }
    this.executeTime = executeTime
  }

  async onCreate() {
    // 作成時に、pendingだった場合Slack通知を送信
    if (this.data.contestStatus !== 'pending') {
      return
    }
    await this.slackNotificator.sendBusinessContest(this.data)
  }

  async onUpdate(beforeData: IBusinessContest) {
    // 下書き中の場合は何もしない
    if (this.data.contestStatus === 'draft') {
      return
    }

    // draftからpendingになった場合、Slackに通知を送信
    if (
      beforeData.contestStatus === 'draft' &&
      this.data.contestStatus === 'pending'
    ) {
      await this.slackNotificator.sendBusinessContest(this.data)
    }

    // pendingからpublishedになったタイミングでチケットを使う
    if (
      beforeData.contestStatus === 'pending' &&
      this.data.contestStatus === 'published'
    ) {
      await this.useTicket()
    }
  }

  async onDelete() {
    // publishedされてたコンテストじゃない場合、何もしない
    if (this.data.contestStatus !== 'published') {
      return
    }
    await this.restoreTicket()
  }

  private async useTicket() {
    await this.firestore.runTransaction(async (transaction) => {
      const businessUser = (
        await transaction.get(this.data.publisher.userReference)
      ).data() as IBusinessUser
      if (didExecuted(businessUser.updatedAt, this.executeTime)) {
        throw new HttpsError('already-exists', 'already executed')
      }
      if (businessUser.ticketCount < 1) {
        throw new HttpsError('resource-exhausted', 'no ticket')
      }
      await this.businessUserRepository.useTicket(
        transaction,
        this.data.publisher.userReference,
        this.data.startDate,
        this.data.endDate
      )
    })
  }

  private async restoreTicket() {
    await this.firestore.runTransaction(async (transaction) => {
      const businessUser = (
        await transaction.get(this.data.publisher.userReference)
      ).data() as IBusinessUser
      if (didExecuted(businessUser.updatedAt, this.executeTime)) {
        throw new HttpsError('already-exists', 'already executed')
      }
      await this.businessUserRepository.restoreTicket(
        transaction,
        this.data.publisher.userReference,
        this.data.startDate,
        this.data.endDate
      )
    })
  }
}
