export interface IContestParticipantsSummary {
  createdAt: FirestoreTimestamp
  updatedAt: FirestoreTimestamp
  participantCount: number
  genderCountMap: { [key: string]: number }
  birthYearCountMap: { [key: string]: number }
  prefectureCountMap: { [key: string]: number }
}
