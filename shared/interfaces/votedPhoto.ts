import { IPhoto } from './photo'

export interface IVotedPhoto {
  createdAt: FirestoreTimestamp
  readonly photo: IPhoto
}
