import * as functions from 'firebase-functions'
import axios from 'axios'
import { IInformation } from '../../shared-camecon/interfaces/information'

export class InformationRepository {
  readonly baseUrl: string = `https://${
    functions.config().microcms.serviceid
  }.microcms.io/api/v1`

  readonly requestConfig = {
    headers: { 'X-API-KEY': functions.config().microcms.apikey }
  }

  get fetchUrl(): string {
    return `${this.baseUrl}/news`
  }

  async fetchAllInformations(): Promise<IInformation[]> {
    const response = await axios.get(this.fetchUrl, this.requestConfig)
    return response.data.contents
  }

  async getInformation(informationId: string): Promise<IInformation> {
    const response = await axios.get(
      `${this.fetchUrl}/${informationId}`,
      this.requestConfig
    )
    return response.data
  }
}
