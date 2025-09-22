import CampaignRepository from '../../repository/campaignRepository'

export class CampaignController {
  private readonly campaignRepository: CampaignRepository

  constructor({
    campaignRepository
  }: {
    campaignRepository: CampaignRepository
  }) {
    this.campaignRepository = campaignRepository
  }

  async onUpdateCampaignStatus(): Promise<void> {
    const campaigns = await this.campaignRepository.fetchNotDraftCampaigns()
    await this.campaignRepository.updateCampaignStatus(campaigns)
  }
}
