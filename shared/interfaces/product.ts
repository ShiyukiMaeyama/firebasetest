import { IImageInfo } from '../interfaces/imageInfo'
import { ProductCategory } from '../types/productCategory'
import { IPhoto } from './photo'

export interface IProduct {
  createdAt: FirestoreTimestamp
  updatedAt: FirestoreTimestamp
  releasedAt: FirestoreTimestamp
  releasedAtString?: string | null
  category: ProductCategory
  productName: string
  productNameInitial: string
  productDescription: string
  makerBrand: string
  brandReference: FirestoreDocumentReference
  seriesNames: string[]
  seriesReferences: FirestoreDocumentReference[]
  reviewRate: number
  totalReviewCount: number
  reviewRate1Count: number
  reviewRate2Count: number
  reviewRate3Count: number
  reviewRate4Count: number
  reviewRate5Count: number
  mainImage?: IImageInfo | null
  subImages?: IImageInfo[] | null
  minPrice: number
  maxPrice: number
  specs: { [key: string]: string }
  kakakuUrl?: string | null
  amazonUrl?: string | null
  rakutenUrl?: string | null
  makerUrl?: string
  makerUrls?: { [key: string]: string }
  sizeSpec?: string
  weightSpec?: string
  accessoriesSpec?: string
  colorSpec?: string
  weeklyUsedCount?: number
  totalUseCount?: number
  lastPostedPhotos?: IPhoto[]
}
