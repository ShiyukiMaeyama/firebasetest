import { PhotoRepository } from '../photo/PhotoRepository'
import { UserRepository } from '../user/UserRepository'
import { VoteRepository } from './VoteRepository'
import { HttpsError } from 'firebase-functions/lib/providers/https'
import { QueuedWriteRepository } from '../../repository/queuedWriteRepository'
import { TBotVoteTrigger } from '../../shared-camecon/interfaces/botVoteTrigger'

export class BotVoteController {
  constructor(
    private readonly firestore: FirebaseFirestore.Firestore,
    private readonly data: TBotVoteTrigger,
    private readonly botAuthIds: string[],
    private readonly photoRepository: PhotoRepository = new PhotoRepository(),
    private readonly userRepository: UserRepository = new UserRepository(
      firestore
    ),
    private readonly voteRepository: VoteRepository = new VoteRepository(
      firestore
    ),
    private readonly queuedWriteRepository: QueuedWriteRepository = new QueuedWriteRepository(
      firestore
    )
  ) {}

  async giveVote() {
    // voteがない写真を取得
    const photos = await this.photoRepository.fetchAllNoVotePhotos(
      this.firestore
    )
    // 一括投票
    const user = await this.userRepository.getUserByAuthId(this.data.botAuthId)
    if (!user) {
      throw new HttpsError('data-loss', 'bot user not exists')
    }
    await this.voteRepository.setVotes(photos, user)
    // 次の準備
    await this.queuedWriteRepository.setNextBotVoteTrigger(
      this.data,
      this.botAuthIds
    )
  }
}
