import { defaultFunctions } from '../functionConstant'
import { DeleteExpiredArchivedUserUseCase } from '../useCase/user/DeleteExpiredArchivedUserUseCase'
import { ArchivedUserRepository } from '../repository/ArchivedUserRepository'
import { firestore } from '../firebaseConstant'

export default defaultFunctions.pubsub
  .schedule('0 0 * * *') // cron設定：毎日AM0時に発動
  .timeZone('Asia/Tokyo')
  .onRun(async () => {
    const archivedUsersRepository = new ArchivedUserRepository(firestore)
    const deleteExpiredArchivedUsersUseCase =
      new DeleteExpiredArchivedUserUseCase(archivedUsersRepository)

    await deleteExpiredArchivedUsersUseCase.exec()
  })
