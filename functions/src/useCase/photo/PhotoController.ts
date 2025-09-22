import { NotificationRepository } from '../notification/NotificationRepository'
import FollowersRepository from '../../repository/followersRepository'
import { PhotoRepository } from './PhotoRepository'
import ProductRepository from '../../repository/productRepository'
import { ImageBuilder } from '../../utils/ImageBuilder'
import { IClarifaiRepository } from '../../repository/ClarifaiRepository'
import admin from 'firebase-admin'
import { IPhoto } from '../../shared-camecon/interfaces/photo'
import { UserRepository } from '../user/UserRepository'
import { getVoteCountFromAward } from '../../shared-camecon/plugins/photoUtils'
import IMessagingService from '../notification/MessagingService'
import { ClarifaiTag } from '../../shared-camecon/types/clarifaiTag'
import { IContest } from '../../shared-camecon/interfaces/contest'
import { PopularTag } from '../../shared-camecon/types/popularTag'
import { AppPostCampaignController } from '../campaign/AppPostCampaignController'
import CampaignRepository from '../../repository/campaignRepository'
import { IContestParticipantRepository } from '../../repository/contestParticipantRepository'
import TagRepository from '../../repository/tagRepository'
import { IMeilisearchRepository } from '../../repository/meilisearchRepository'
import { logError } from '../../utils/errorLogger'
import { ModerationTags } from '../../shared-camecon/types/moderationTags'
import { moderationThreshold } from '../../shared-camecon/constants'

export default class PhotoController {
  private readonly meilisearchRepository?: IMeilisearchRepository
  private readonly clarifaiRepository?: IClarifaiRepository
  private readonly reference: FirebaseFirestore.DocumentReference
  private readonly contestReference: FirebaseFirestore.DocumentReference
  private readonly firestore: FirebaseFirestore.Firestore
  private readonly messagingService?: IMessagingService
  private readonly userRepository: UserRepository
  private readonly contestParticipantRepository: IContestParticipantRepository
  private readonly tagRepository: TagRepository

  constructor({
    reference,
    userRepository,
    contestParticipantRepository,
    meilisearchRepository,
    clarifaiRepository,
    messagingService,
    tagRepository
  }: {
    reference: FirebaseFirestore.DocumentReference
    userRepository: UserRepository
    tagRepository: TagRepository
    contestParticipantRepository: IContestParticipantRepository
    meilisearchRepository?: IMeilisearchRepository
    clarifaiRepository?: IClarifaiRepository
    messagingService?: IMessagingService
  }) {
    this.meilisearchRepository = meilisearchRepository
    this.clarifaiRepository = clarifaiRepository
    this.reference = reference
    this.contestReference = reference.parent.parent! // コンテストは必ず存在してるはず
    this.firestore = reference.firestore
    this.messagingService = messagingService
    this.userRepository = userRepository
    this.contestParticipantRepository = contestParticipantRepository
    this.tagRepository = tagRepository
  }

  // 写真が投稿された時に発動（公式コンテスト、ユーザーコンテスト）
  async onCreate(photo: IPhoto) {
    const batch = this.firestore.batch()

    // 投稿者のフォロワーを全員写真のドキュメントに追加（Timeline用）
    const followers = await new FollowersRepository(
      this.firestore
    ).fetchUserFollowers(photo.authId)
    const followersAuthIds = followers.map(
      (follower) => follower.userReference.id
    )
    new PhotoRepository().addFollowersAuthIdsInBatch(
      batch,
      this.reference,
      followersAuthIds
    )

    // プロダクトが登録されてる場合、そのプロダクトのtotalUseCountをincrement
    const productRepository = new ProductRepository(this.firestore)
    const cameraReference = photo.exif?.cameraReference
    const lensReference = photo.exif?.lensReference
    if (cameraReference) {
      const cameraProduct = await productRepository.fetchProduct(
        cameraReference.id
      )
      productRepository.incrementTotalUseCountInBatch({
        batch,
        productReference: cameraReference,
        productData: cameraProduct!,
        photoData: photo
      })
    }
    if (lensReference) {
      const lensProduct = await productRepository.fetchProduct(lensReference.id)
      productRepository.incrementTotalUseCountInBatch({
        batch,
        productReference: lensReference,
        productData: lensProduct!,
        photoData: photo
      })
    }

    await batch.commit()

    // Cameconアプリ投稿キャンペーン
    await new AppPostCampaignController({
      firestore: this.firestore,
      notificationRepository: new NotificationRepository(this.firestore),
      campaignRepository: new CampaignRepository(this.firestore),
      photoReference: this.reference,
      photoData: photo
    }).participateToCampaign()

    // 投稿者ユーザーの投稿写真の数値をインクリメント
    await this.userRepository.updateUserPostedPhotoStatistics({
      photo,
      incrementValue: 1
    })

    // 入ってない場合、ユーザーのContestParticipantドキュメントを作成
    await this.contestParticipantRepository.addContestParticipant({
      authId: photo.authId,
      userId: photo.userId,
      username: photo.username,
      imageInfo: photo.userImageInfo
    })

    // ClarifaiのAPIを叩いて写真のタグとそのスコア、そしてModerationに必要なタグを取得してphoto documentに追加
    const photoUrl = new ImageBuilder(
      photo.photoImageInfo.path
    ).getFullSizeUrl()

    const maxErrorCount = 3
    let errorCount = 0
    let generalTags: ClarifaiTag[] | undefined = undefined
    let moderationTags: ModerationTags | undefined = undefined

    while (errorCount < maxErrorCount) {
      try {
        generalTags = await this.clarifaiRepository?.fetchPhotoGeneralTags(
          photoUrl
        )
        moderationTags =
          await this.clarifaiRepository?.fetchPhotoModerationTags(photoUrl)
        if (!generalTags || !moderationTags) {
          break
        }
        await this.reference.update({
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          tags: generalTags.length ? generalTags.map((tag) => tag.name) : null,
          tagScores: generalTags.length
            ? generalTags.map((tag) => tag.score)
            : null,
          moderationTags: moderationTags
        })
        await this.updateContestFields(generalTags)
        await this.updateTags(generalTags)
        break
      } catch (error) {
        console.error(error)
        errorCount++
      }
    }

    // Clarifai API のエラーが毎回返ってきた場合
    if (errorCount >= maxErrorCount) {
      await this.reference.update({
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        tags: null,
        tagScores: null
      })
      await this.updateContestFields()
      logError(
        new Error(
          `Could not get tags for photo with path ${this.reference.path}`
        )
      )
    }

    // Meilisearch の photo インデックスにドキュメントを追加
    await this.meilisearchRepository
      ?.addPhoto(this.reference.id, this.reference.path, photo)
      .catch((error) => {
        logError(error)
      })
  }

  private isDangerousPhoto(moderationTags?: ModerationTags): boolean {
    if (!moderationTags) {
      // ModerationTagsがない場合は悪質な写真ではないと判断
      return true
    }
    return [moderationTags.gore, moderationTags.explicit].some(
      (score) => score > moderationThreshold
    )
  }

  // PhotoにAwardが授与されたら通知を送ってチケットを配る
  async onUpdate(beforePhoto: IPhoto, afterPhoto: IPhoto) {
    await this.meilisearchRepository
      ?.updatePhoto(this.reference.id, afterPhoto)
      .catch((error) => {
        logError(error)
      })

    // Awardをもらってない場合は早期return
    if (!afterPhoto.award || !this.hasNewAward(beforePhoto, afterPhoto)) {
      return
    }

    const notificationRepository = new NotificationRepository(this.firestore)

    // 投稿者ユーザーのアワードの数値をインクリメント
    await this.userRepository.updateUserAwardsStatistics({
      photo: afterPhoto,
      incrementValue: 1
    })

    const batch = this.firestore.batch()

    notificationRepository.createAwardNotificationInBatch({
      batch,
      photoReference: this.reference,
      photoPosterAuthId: afterPhoto.authId,
      photoTitle: afterPhoto.photoTitle,
      photoImageInfo: afterPhoto.photoImageInfo,
      photoAward: afterPhoto.award
    })

    // チケットを配るのはユーザーコンテストだけ
    if (afterPhoto.contest.contestType === 'user') {
      this.userRepository.increaseVoteCountInBatch({
        batch,
        userDocumentReference: this.userRepository.getUserDocumentReferenceById(
          afterPhoto.authId
        ),
        voteCount: getVoteCountFromAward(afterPhoto.award)
      })
    }

    await batch.commit()

    // contestParticipant ドキュメントを更新
    await this.contestParticipantRepository.addContestParticipantAward(
      afterPhoto.authId,
      afterPhoto.award
    )

    await this.messagingService?.sendAwardReceivedMessage({
      photoReference: this.reference,
      photo: afterPhoto
    })
  }

  private hasNewAward(beforePhoto: IPhoto, afterPhoto: IPhoto): boolean {
    return beforePhoto.award !== afterPhoto.award
  }

  // 写真が投稿されたコンテストの人気タグと投稿数を更新
  private async updateContestFields(photoTags: ClarifaiTag[] = []) {
    const contestSnapshot = await this.contestReference.get()
    const contest = contestSnapshot.data() as IContest
    const contestTags = contest.popularTags || []
    const maxPopularTagCount = 50

    // このコンテストですでに出てきたタグの場合、count をincrementする
    const incrementedPopularTags = contestTags.map((tag) => {
      const needsIncrement = !!photoTags.find(
        (photoTag) => photoTag.name === tag.name
      )
      return needsIncrement
        ? {
            name: tag.name,
            count: tag.count + 1
          }
        : tag
    })

    // このコンテストで初めて出てきたタグの場合、count=1 で作成する
    const newPopularTags: PopularTag[] = photoTags
      .filter(
        (photoTag) =>
          !contestTags.find((contestTag) => contestTag.name === photoTag.name)
      )
      .map((photoTag) => {
        return {
          name: photoTag.name,
          count: 1
        }
      })

    // countが大きい順でソートし、一定数だけ保存する
    const updatedPopularTags: PopularTag[] = [
      ...incrementedPopularTags,
      ...newPopularTags
    ]
      .sort((a, b) => {
        return b.count - a.count
      })
      .slice(0, maxPopularTagCount)

    await this.contestReference.update({
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      postedPhotosCount: admin.firestore.FieldValue.increment(1),
      popularTags: updatedPopularTags
    })
  }

  // 検索用のタグ一覧を更新
  private async updateTags(tags: ClarifaiTag[]) {
    const batch = this.firestore.batch()

    // 写真に対するタグの追加を検索用のタグコレクションに反映
    for (const tag of tags) {
      this.tagRepository.increaseCountInBatch(batch, tag.name)
    }

    await batch.commit()
  }
}
