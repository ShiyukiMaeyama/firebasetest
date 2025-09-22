import { Award } from '../types/award'
import { IUserPreview } from './userPreview'

export interface IContestParticipant {
  readonly createdAt: FirestoreTimestamp
  readonly updatedAt: FirestoreTimestamp
  readonly user: IUserPreview
  readonly award: Award | null
}
