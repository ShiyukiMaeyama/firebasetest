import { isEmulator } from '../../functionConstant'
import admin from 'firebase-admin'
import sendGrid from '@sendgrid/mail'
import { config } from 'firebase-functions'
import { FirebaseConfig } from '../../@types/firebaseConfig'
import { IUserContest } from '../../shared-camecon/interfaces/contest'
import { isDev } from '../../firebaseConstant'
import { ImageBuilder } from '../../utils/ImageBuilder'
import { IUser } from '../../shared-camecon/interfaces/user'

export default interface IEmailService {
  sendUserContestFinishedEmail({
    authIds,
    userContest
  }: {
    authIds: string[]
    userContest: IUserContest
  }): Promise<void>

  sendInactiveUserEmails({ users }: { users: IUser[] }): Promise<void>

  sendPhotoDownloadUrl({
    authId,
    contestTitle,
    zipFileUrl
  }: {
    authId: string
    contestTitle: string
    zipFileUrl: string
  }): Promise<void>

  sendMessageReceivedEmail({
    authId,
    senderAuthId,
    senderUsername
  }: {
    authId: string
    senderAuthId: string
    senderUsername: string
  }): Promise<void>
}

export class EmailService implements IEmailService {
  private readonly auth: admin.auth.BaseAuth
  private readonly firebaseConfig: FirebaseConfig

  constructor(_auth: admin.auth.BaseAuth) {
    this.auth = _auth
    this.firebaseConfig = config() as FirebaseConfig
    sendGrid.setApiKey(this.firebaseConfig.sendgrid.key)
  }

  async sendUserContestFinishedEmail({
    authIds,
    userContest
  }: {
    authIds: string[]
    userContest: IUserContest
  }): Promise<void> {
    await this.sendEmails({
      authIds,
      asmGroupId:
        this.firebaseConfig.sendgrid.unsubscribeGroupId.contestFinished,
      templateId: this.firebaseConfig.sendgrid.templates.contestFinished,
      templateData: {
        photo_url: new ImageBuilder(
          userContest.contestImageInfo.path
        ).getMediumThumbnailUrl(),
        contest_title: userContest.contestTitle,
        contest_url: `https://${this.firebaseConfig.root.domain}/user/${userContest.publisher.userId}/contest/${userContest.contestId}`
      }
    })
  }

  async sendInactiveUserEmails({ users }: { users: IUser[] }): Promise<void> {
    await this.sendEmails({
      authIds: users.map((user) => user.authId),
      templateId: this.firebaseConfig.sendgrid.templates.inactiveUsers,
      asmGroupId: this.firebaseConfig.sendgrid.unsubscribeGroupId.inactiveUsers
    })
  }

  async sendMessageReceivedEmail({
    authId,
    senderAuthId,
    senderUsername
  }: {
    authId: string
    senderAuthId: string
    senderUsername: string
  }): Promise<void> {
    await this.sendEmails({
      authIds: [authId],
      templateId: this.firebaseConfig.sendgrid.templates.messageReceived,
      asmGroupId:
        this.firebaseConfig.sendgrid.unsubscribeGroupId.messageReceived,
      templateData: {
        sender_username: senderUsername,
        conversation_url: `https://${this.firebaseConfig.root.domain}/messages/${senderAuthId}-${authId}`
      }
    })
  }

  private async sendEmails({
    authIds,
    asmGroupId,
    templateId,
    templateData
  }: {
    authIds: string[]
    asmGroupId?: string
    templateId: string
    templateData?: any
  }) {
    if (isEmulator || isDev) {
      // Prodじゃない場合はメールを送信しない
      console.warn('This is development environment, no email will be sent')
      return
    }

    const emails = await this.getUserEmailsFromAuthIds(
      authIds.filter((authId) => authId!!)
    )

    if (!emails.length) {
      return
    }

    const emailBodies = emails.map((email) => ({
      to: email,
      asm: asmGroupId ? { groupId: Number(asmGroupId) } : undefined,
      from: {
        email: 'noreply@camecon.me',
        name: 'Camecon'
      },
      templateId,
      dynamic_template_data: templateData || {}
    }))

    await sendGrid.send(emailBodies)
  }

  private async getUserEmailsFromAuthIds(authIds: string[]): Promise<string[]> {
    const emails = await Promise.all(
      authIds.map(async (authId: string) => {
        const user = await this.auth.getUser(authId)
        return user.email || null
      })
    )
    return emails.filter((email) => !!email) as string[]
  }

  async sendPhotoDownloadUrl({
    authId,
    contestTitle,
    zipFileUrl
  }: {
    authId: string
    contestTitle: string
    zipFileUrl: string
  }): Promise<void> {
    await this.sendEmails({
      authIds: [authId],
      templateId: this.firebaseConfig.sendgrid.templates.photoDownloadRequest,
      templateData: {
        contest_title: contestTitle,
        download_url: zipFileUrl
      }
    })
  }
}
