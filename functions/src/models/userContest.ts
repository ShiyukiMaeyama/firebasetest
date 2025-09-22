import admin from 'firebase-admin'
import { IContest, IUserContest } from '../shared-camecon/interfaces/contest'
import { firestore } from '../firebaseConstant'
import { IImageInfo } from '../shared-camecon/types/imageInfo'
import { ContestPublisher } from '../shared-camecon/interfaces/contestPublisher'

export default class UserContest implements IContest, IUserContest {
  createdAt: Date
  updatedAt: Date
  contestId: string
  startDate: Date
  endDate: Date
  contestTitle: string
  contestImageInfo: IImageInfo
  contestDetail: string
  entryRule: string
  cameraRule: string
  contestRule: string
  examination: string
  awardDescription: string

  private referencePath: string
  private publisherFields: {
    userId: string
    username: string
    userReferencePath: string
  }

  get reference(): admin.firestore.DocumentReference {
    return firestore.doc(this.referencePath)
  }

  get publisher(): ContestPublisher {
    return {
      userId: this.publisherFields.userId,
      username: this.publisherFields.username,
      userReference: firestore.doc(this.publisherFields.userReferencePath)
    }
  }

  constructor(path: string, contestData: IUserContest) {
    this.referencePath = path
    this.contestId = contestData.contestId
    this.createdAt = (
      contestData.createdAt as admin.firestore.Timestamp
    ).toDate()
    this.updatedAt = (
      contestData.updatedAt as admin.firestore.Timestamp
    ).toDate()
    this.startDate = (
      contestData.startDate as admin.firestore.Timestamp
    ).toDate()
    this.endDate = (contestData.endDate as admin.firestore.Timestamp).toDate()
    this.contestTitle = contestData.contestTitle
    this.contestImageInfo = contestData.contestImageInfo
    this.contestDetail = contestData.contestDetail
    this.entryRule = contestData.entryRule
    this.cameraRule = contestData.cameraRule
    this.contestRule = contestData.contestRule
    this.examination = contestData.examination
    this.awardDescription = contestData.awardDescription
    this.publisherFields = {
      userId: contestData.publisher.userId,
      username: contestData.publisher.userId,
      userReferencePath: contestData.publisher.userReference.path
    }
  }

  static fromDocumentSnapshot(
    document: admin.firestore.DocumentSnapshot
  ): UserContest {
    const data = document.data() as IUserContest
    return new UserContest(document.ref.path, data)
  }
}
