export interface IScrape {
  createdAt: FirestoreTimestamp
  updatedAt: FirestoreTimestamp
  url: string
  pageCount: number
}
