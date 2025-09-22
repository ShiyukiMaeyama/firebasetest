export interface IContestStats {
  readonly createdAt: FirestoreTimestamp
  readonly updatedAt: FirestoreTimestamp
  readonly statsDate: FirestoreTimestamp
  readonly voteCount: number
  readonly postCount: number
  readonly totalVoteCount: number
  readonly totalPostCount: number
}
