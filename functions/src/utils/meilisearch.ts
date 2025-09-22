import { MeiliSearch } from 'meilisearch'
import { IPhoto } from '../shared-camecon/interfaces/photo'

export type IndexDocument<T> = T & {
  _firestore_id: string
  _firestore_path: string
}

export const getMeilisearchIndexes = () => {
  const client = new MeiliSearch({
    host: process.env.MEILISEARCH_URL ?? '',
    apiKey: process.env.MEILISEARCH_API_KEY ?? ''
  })

  return {
    photo: client.index<IndexDocument<IPhoto>>('photo')
  }
}

export type MeilisearchIndexes = ReturnType<typeof getMeilisearchIndexes>
