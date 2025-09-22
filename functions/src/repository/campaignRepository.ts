import * as FirestoreKey from '../firestoreKeys'
import { dayjs } from '../utils/dayjs'
import { timestampToDate } from '../utils/timeUtils'
import * as admin from 'firebase-admin'
import { commitInfiniteBatch } from '../utils/batchUtils'
import { ICampaign } from '../shared-camecon/interfaces/campaign'
import { CampaignStatus } from '../shared-camecon/types/campaignStatus'
import { ICampaignUser } from '../shared-camecon/interfaces/campaignUser'

export default class CampaignRepository {
  readonly firestore: FirebaseFirestore.Firestore
  readonly campaignCollection: FirebaseFirestore.CollectionReference

  constructor(firestore: FirebaseFirestore.Firestore) {
    this.firestore = firestore
    this.campaignCollection = firestore.collection(FirestoreKey.Campaigns)
  }

  private getCampaignUserDocumentReference({
    authId,
    campaignId
  }: {
    authId: string
    campaignId: string
  }): FirebaseFirestore.DocumentReference {
    return this.campaignCollection
      .doc(campaignId)
      .collection(FirestoreKey.CampaignUsers)
      .doc(authId)
  }

  async hasUserAlreadyParticipated({
    authId,
    campaignId
  }: {
    authId: string
    campaignId: string
  }): Promise<boolean> {
    const campaignUser = await this.getCampaignUserDocumentReference({
      authId,
      campaignId
    }).get()
    return campaignUser.exists
  }

  async fetchNotDraftCampaigns(): Promise<ICampaign[]> {
    const snapshot = await this.campaignCollection
      .where('campaignStatus', '!=', 'draft')
      .get()
    return snapshot.docs.map((doc) => doc.data() as ICampaign)
  }

  async fetchActiveCampaign(campaignId: string): Promise<ICampaign | null> {
    const snapshot = await this.campaignCollection
      .where('campaignId', '==', campaignId)
      .where('campaignStatus', '==', 'active')
      .get()
    return snapshot.empty ? null : (snapshot.docs[0].data() as ICampaign)
  }

  async updateCampaignStatus(campaigns: ICampaign[]): Promise<void> {
    const batchOperations = campaigns.map((campaign) => {
      const startDate = timestampToDate(campaign.startAt)
      const endDate = timestampToDate(campaign.endAt)
      const updatedStatus: CampaignStatus = dayjs()
        .tz()
        .isBetween(startDate, endDate)
        ? 'active'
        : 'inactive'
      return (batch: FirebaseFirestore.WriteBatch) => {
        batch.update(this.campaignCollection.doc(campaign.campaignId), {
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          campaignStatus: updatedStatus
        })
      }
    })
    await commitInfiniteBatch(this.firestore, batchOperations, 250)
  }

  addCampaignUser({
    batch,
    authId,
    campaign,
    photoReference,
    contestReference
  }: {
    batch: FirebaseFirestore.WriteBatch
    authId: string
    campaign: ICampaign
    photoReference?: FirestoreDocumentReference
    contestReference?: FirestoreDocumentReference
  }): void {
    const userReference = this.firestore
      .collection(FirestoreKey.Users)
      .doc(authId)
    const campaignUser: ICampaignUser = {
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      userReference,
      ...(!!contestReference && { contestReference }),
      ...(!!photoReference && { photoReference })
    }
    batch.update(userReference, {
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      voteCount: admin.firestore.FieldValue.increment(
        campaign.rewardTicketCount
      )
    })
    batch.update(this.campaignCollection.doc(campaign.campaignId), {
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      campaignUsersCount: admin.firestore.FieldValue.increment(1)
    })
    batch.set(
      this.getCampaignUserDocumentReference({
        authId,
        campaignId: campaign.campaignId
      }),
      campaignUser
    )
  }
}
