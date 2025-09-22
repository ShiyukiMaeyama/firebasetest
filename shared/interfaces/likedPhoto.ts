import { IPhoto } from './photo'

export interface ILikedPhoto {
  readonly createdAt: FirestoreTimestamp
  readonly photo: IPhoto
}
