import moment from 'moment-timezone'
import { ImageBuilder } from './ImageBuilder'
import admin from 'firebase-admin'
import axios from 'axios'
import {
  IBusinessContest,
  IPendingContest
} from '../shared-camecon/interfaces/contest'
import { IArchivedUser, IUser } from '../shared-camecon/interfaces/user'
import { IPhoto } from '../shared-camecon/interfaces/photo'
import { FirebaseConfig, FirebaseConfigSlack } from '../@types/firebaseConfig'
import { toDateFromTimestamp } from '../firebaseConstant'
import { dayjs } from './dayjs'

export default class SlackNotificator {
  private readonly slackConfig: FirebaseConfigSlack
  private readonly domain: string
  private readonly adminDomain: string

  constructor({ firebaseConfig }: { firebaseConfig: FirebaseConfig }) {
    this.slackConfig = firebaseConfig.slack
    this.domain = firebaseConfig.root.domain
    this.adminDomain = firebaseConfig.root.adminDomain
    if (
      !this.slackConfig.contestWebhookUrl ||
      !this.slackConfig.reportWebhookUrl ||
      !this.domain ||
      !this.adminDomain
    ) {
      throw new Error(
        `no webhook url or domain ${this.slackConfig.contestWebhookUrl}, ${this.domain}, ${this.adminDomain}`
      )
    }
  }

  /**
   * コンテストが投稿されたことを通知
   * @param pendingContest
   */
  async sendPendingContest(pendingContest: IPendingContest) {
    if (this.domain.includes('dev')) {
      return
    }
    const dateFormat = 'YYYY/MM/DD'
    const contestStartDate = moment(
      (pendingContest.startDate as admin.firestore.Timestamp).toDate()
    ).format(dateFormat)
    const contestEndDate = moment(
      (pendingContest.endDate as admin.firestore.Timestamp).toDate()
    ).format(dateFormat)
    const userUrl = `https://${this.domain}/user/${pendingContest.publisher.userId}`
    const adminUrl = `https://${this.adminDomain}/contests/${pendingContest.contestId}?type=pending`
    const text = `コンテストが投稿されたンゴ！確認してンゴ！ <!channel>
    承認する場合は<${adminUrl}|管理画面>から承認するンゴ！

    コンテスト名： ${pendingContest.contestTitle}
    コンテスト詳細： ${pendingContest.contestDetail}
    コンテスト開始： ${contestStartDate}
    コンテスト終了： ${contestEndDate}
    開催者名： <${userUrl}|${pendingContest.publisher.username}>
    コンテストカバー写真： ${new ImageBuilder(
      pendingContest.contestImageInfo.path
    ).getMediumThumbnailUrl()}`

    await this.sendSlack(this.slackConfig.contestWebhookUrl, text)
  }

  /**
   * ビジネスコンテストが申請されたことを通知
   * @param businessContest
   */
  async sendBusinessContest(businessContest: IBusinessContest) {
    if (this.domain.includes('dev')) {
      return
    }
    const dateFormat = 'YYYY/MM/DD'
    const contestStartDate = dayjs(
      toDateFromTimestamp(businessContest.startDate)
    )
      .tz()
      .format(dateFormat)
    const contestEndDate = dayjs(toDateFromTimestamp(businessContest.endDate))
      .tz()
      .format(dateFormat)
    const userUrl = `https://${this.domain}/business/${businessContest.publisher.userId}`
    const adminUrl = `https://${this.adminDomain}/contests/${businessContest.contestId}/review`
    const text = `ビジネスコンテストが申請されたンゴ！確認してンゴ！ <!channel>
    <${adminUrl}|管理画面>からレビューするンゴ！

    コンテスト名： ${businessContest.contestTitle}
    コンテスト詳細： ${businessContest.contestDetail}
    コンテスト開始： ${contestStartDate}
    コンテスト終了： ${contestEndDate}
    開催者名： <${userUrl}|${businessContest.publisher.username}>
    コンテストカバー写真： ${new ImageBuilder(
      businessContest.contestImageInfo.path
    ).getMediumThumbnailUrl()}`

    await this.sendSlack(this.slackConfig.contestWebhookUrl, text)
  }

  /**
   * ユーザーが通報されたらSlackに通知する
   * @param user
   * @param reportedUser
   * @param reason
   */
  async sendUserReported(user: IUser, reportedUser: IUser, reason: string) {
    const userUrl = `https://${this.domain}/user/${user.userId}`
    const reportedUserUrl = `https://${this.domain}/user/${reportedUser.userId}`
    const text = `ユーザーが通報されたンゴ！確認してンゴ！ <!channel>
    通報をしたユーザー： ${userUrl}
    通報されたユーザー： ${reportedUserUrl}
    理由： ${reason}`

    await this.sendSlack(this.slackConfig.reportWebhookUrl, text)
  }

  /**
   * 写真が通報されたらSlackに通知する
   * @param user
   * @param reportedPhoto
   * @param reason
   */
  async sendPhotoReported(user: IUser, reportedPhoto: IPhoto, reason: string) {
    const userUrl = `https://${this.domain}/user/${user.userId}`
    const reportedPhotoUrl = new ImageBuilder(
      reportedPhoto.photoImageInfo.path
    ).getMediumThumbnailUrl()
    const reportedUserUrl = `https://${this.domain}/user/${reportedPhoto.userId}`
    const text = `写真が通報されたンゴ！確認してンゴ！ <!channel>
    通報をしたユーザー： ${userUrl}
    通報された写真： ${reportedPhotoUrl}
    通報された写真の投稿者： ${reportedUserUrl}
    理由： ${reason}`

    await this.sendSlack(this.slackConfig.reportWebhookUrl, text)
  }

  /**
   * 会員がやめた理由を送信
   */
  async sendDeletedUser(user: IArchivedUser) {
    const userUrl = `https://${this.domain}/user/${user.authId}`
    const text = `会員がやめちゃったンゴ...やめた理由を確認して改善するンゴ！
    やめたユーザー： ${userUrl}
    理由： ${user.reason}
    詳細： ${user.reasonDetail}`
    await this.sendSlack(this.slackConfig.reportWebhookUrl, text)
  }

  private async sendSlack(webhookUrl: string, text: string) {
    const param = { text: text }
    const headers = { 'Content-Type': 'application/x-www-form-urlencoded' }
    await axios.post(webhookUrl, param, { headers: headers })
  }
}
