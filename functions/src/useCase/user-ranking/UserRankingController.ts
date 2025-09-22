import { UserRepository } from '../user/UserRepository'

export class UserRankingController {
  private readonly rankingUserCount: number = 50
  private readonly userRepository: UserRepository

  constructor({ userRepository }: { userRepository: UserRepository }) {
    this.userRepository = userRepository
  }

  async onUpdateUserRanking(): Promise<void> {
    await this.userRepository.updateUserRank({
      rankingUserCount: this.rankingUserCount
    })
  }
}
