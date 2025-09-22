export interface IContestVoteSession {
  readonly createdAt: FirestoreTimestamp
  readonly updatedAt: FirestoreTimestamp
  readonly voters: Record<string, string[]>
}
