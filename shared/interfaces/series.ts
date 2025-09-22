import { ProductCategory } from '../types/productCategory'

export interface ISeries {
  createdAt: FirestoreTimestamp
  updatedAt: FirestoreTimestamp
  productCategory: ProductCategory
  seriesName: string
  seriesCount: number
  makerBrand: string
  parentSeriesName: string | null
  parentSeriesReference: FirestoreDocumentReference | null
  productReferences: { [key: string]: FirestoreDocumentReference }
}
