import { UserRepository } from '../user/UserRepository'
import { IVotedPhoto } from '../../shared-camecon/interfaces/votedPhoto'

export class VotedPhotoController {
  private readonly userRepository: UserRepository

  constructor({ userRepository }: { userRepository: UserRepository }) {
    this.userRepository = userRepository
  }

  // 投票した写真が追加されたら、その写真の投稿者の数値を更新する
  async onVotedPhotoCreated(
    snapshot: FirebaseFirestore.DocumentSnapshot
  ): Promise<void> {
    const votedPhoto = snapshot.data() as IVotedPhoto
    await this.userRepository.updateUserVoteStatistics(votedPhoto.photo)
  }
}
