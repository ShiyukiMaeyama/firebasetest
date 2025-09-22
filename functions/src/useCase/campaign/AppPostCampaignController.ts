import CampaignRepository from '../../repository/campaignRepository'
import { NotificationRepository } from '../notification/NotificationRepository'
import { CameconCampaigns } from '../../shared-camecon/types/cameconCampaigns'
import { IPhoto } from '../../shared-camecon/interfaces/photo'

// https://ragna-rock.atlassian.net/wiki/spaces/RAGNAROCK/pages/833355780
export class AppPostCampaignController {
  private readonly campaignId: string = CameconCampaigns.AppPostCampaign
  private readonly firestore: FirebaseFirestore.Firestore
  private readonly campaignRepository: CampaignRepository
  private readonly notificationRepository: NotificationRepository
  private readonly photoReference: FirebaseFirestore.DocumentReference
  private readonly photoData: IPhoto

  constructor({
    firestore,
    notificationRepository,
    campaignRepository,
    photoReference,
    photoData
  }: {
    firestore: FirebaseFirestore.Firestore
    notificationRepository: NotificationRepository
    campaignRepository: CampaignRepository
    photoReference: FirebaseFirestore.DocumentReference
    photoData: IPhoto
  }) {
    this.firestore = firestore
    this.campaignRepository = campaignRepository
    this.notificationRepository = notificationRepository
    this.photoReference = photoReference
    this.photoData = photoData
  }

  async participateToCampaign(): Promise<void> {
    if (this.photoData.postedFrom !== 'app') {
      // そもそもアプリから投稿されている写真ではない場合、何もしない
      return
    }
    const campaign = await this.campaignRepository.fetchActiveCampaign(
      this.campaignId
    )
    if (!campaign) {
      // キャンペーンが存在しない、または有効でない場合、何もしない
      return
    }
    const hasUserAlreadyParticipated =
      await this.campaignRepository.hasUserAlreadyParticipated({
        authId: this.photoData.authId,
        campaignId: this.campaignId
      })
    if (hasUserAlreadyParticipated) {
      // 参加済みなので何もしない
      return
    }

    const batch = this.firestore.batch()
    // ユーザーをcampaignUsersサブコレクションに追加し、報酬チケットを与える
    this.campaignRepository.addCampaignUser({
      batch,
      authId: this.photoData.authId,
      campaign,
      photoReference: this.photoReference,
      contestReference: this.photoReference.parent.parent!
    })
    // 通知を送る
    this.notificationRepository.createCampaignNotificationInBatch({
      batch,
      authId: this.photoData.authId,
      campaign
    })
    await batch.commit()
  }
}
