import { IPhoto } from '../../shared-camecon/interfaces/photo'
import { IReport } from '../../shared-camecon/interfaces/report'
import { IUser } from '../../shared-camecon/interfaces/user'
import SlackNotificator from '../../utils/SlackNotificator'
import { config } from 'firebase-functions'
import { FirebaseConfig } from '../../@types/firebaseConfig'

/**
 * 写真またはユーザーが通報されたら運営チームの通知する
 */
export class ReportController {
  private snapshot: FirebaseFirestore.DocumentSnapshot
  private notificator = new SlackNotificator({
    firebaseConfig: config() as FirebaseConfig
  })

  constructor(snapshot: FirebaseFirestore.DocumentSnapshot) {
    this.snapshot = snapshot
  }

  async onCreate() {
    const reportData = this.snapshot.data() as IReport
    const userData = (await reportData.userReference.get()).data() as IUser

    if (reportData.reportedUserReference) {
      const reportedUserData = (
        await reportData.reportedUserReference.get()
      ).data() as IUser
      await this.notificator.sendUserReported(
        userData,
        reportedUserData,
        reportData.reason
      )
      return
    }

    if (reportData.reportedPhotoReference) {
      const reportedPhotoData = (
        await reportData.reportedPhotoReference.get()
      ).data() as IPhoto
      await this.notificator.sendPhotoReported(
        userData,
        reportedPhotoData,
        reportData.reason
      )
    }
  }
}
