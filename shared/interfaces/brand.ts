import { ProductCategory } from '../types/productCategory'

export interface IBrand {
  createdAt: FirestoreTimestamp
  updatedAt: FirestoreTimestamp
  productCategories: ProductCategory[]
  makerBrand: string
}
