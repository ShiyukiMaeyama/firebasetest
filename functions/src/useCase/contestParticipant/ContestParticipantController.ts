import { HttpsError } from 'firebase-functions/lib/providers/https'
import { UserRepository } from '../user/UserRepository'
import { ContestParticipantSummaryRepository } from '../../repository/contestParticipantSummaryRepository'

export default class ContestParticipantController {
  private readonly firestore: FirebaseFirestore.Firestore
  private readonly participantAuthId: string
  private readonly userRepository: UserRepository
  private readonly contestParticipantSummaryRepository: ContestParticipantSummaryRepository

  constructor({
    snapshot,
    contestParticipantSummaryRepository,
    userRepository
  }: {
    snapshot: FirestoreDocumentSnapshot
    contestParticipantSummaryRepository: ContestParticipantSummaryRepository
    userRepository: UserRepository
  }) {
    this.firestore = snapshot.ref.firestore
    this.userRepository = userRepository

    const conversationReference = snapshot.ref.parent.parent
    if (!conversationReference) {
      throw new HttpsError('internal', 'conversation not found')
    }
    this.participantAuthId = snapshot.ref.id
    this.contestParticipantSummaryRepository =
      contestParticipantSummaryRepository
  }

  async onCreate(): Promise<void> {
    const user = await this.userRepository.getUserByAuthId(
      this.participantAuthId
    )
    if (!user) {
      throw new HttpsError('internal', 'user not found')
    }

    await this.contestParticipantSummaryRepository.addParticipant(user)
  }
}
