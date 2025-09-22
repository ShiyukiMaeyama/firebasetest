import { defaultFunctions } from '../functionConstant'
import * as FirestoreKey from '../firestoreKeys'
import FollowerController from '../useCase/follower/FollowerController'
import { IFollower } from '../shared-camecon/interfaces/follower'
import { logError } from '../utils/errorLogger'
import { MessagingService } from '../useCase/notification/MessagingService'
import FollowersRepository from '../repository/followersRepository'

export default defaultFunctions.firestore
  .document(
    `${FirestoreKey.Users}/{userDocumentId}/${FirestoreKey.Followers}/{followerDocumentId}`
  )
  .onDelete(async (snapshot, _context) => {
    const followerData = snapshot.data() as IFollower
    await new FollowerController({
      reference: snapshot.ref,
      messagingService: new MessagingService(),
      followersRepository: new FollowersRepository(snapshot.ref.firestore)
    })
      .onDelete(followerData)
      .catch((error) => {
        logError(error)
        throw error
      })
  })
