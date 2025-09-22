export interface IArchivedUserRepository {
  deleteExpired(): Promise<void>
}
