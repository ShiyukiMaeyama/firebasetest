import { IArchivedUserRepository } from './IArchivedUserRepository'

export class DeleteExpiredArchivedUserUseCase {
  constructor(private archivedUserRepository: IArchivedUserRepository) {}

  async exec() {
    await this.archivedUserRepository.deleteExpired()
  }
}
