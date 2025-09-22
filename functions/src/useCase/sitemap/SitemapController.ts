import * as functions from 'firebase-functions'
import { SitemapItemLoose, SitemapStream, streamToPromise } from 'sitemap'
import { Readable } from 'stream'
import {
  IBusinessContest,
  IContest,
  IUserContest
} from '../../shared-camecon/interfaces/contest'
import { IInformation } from '../../shared-camecon/interfaces/information'
import { IPhoto } from '../../shared-camecon/interfaces/photo'
import { IUser } from '../../shared-camecon/interfaces/user'
import BusinessUserRepository from '../../repository/businessUserRepository'
import { ImageBuilder } from '../../utils/ImageBuilder'
import { ContestRepository } from '../contest/ContestRepository'
import { UserContestRepository } from '../contest/UserContestRepository'
import { InformationRepository } from '../information/InformationRepository'
import { PhotoRepository } from '../photo/PhotoRepository'
import { UserRepository } from '../user/UserRepository'

export default class SitemapController {
  private maxPhotoUrlCount = 10000
  private firestore: FirebaseFirestore.Firestore
  private response: functions.Response
  private userRepository: UserRepository
  private contestRepository: ContestRepository
  private userContestRepository: UserContestRepository
  private businessContestRepository: BusinessUserRepository
  private photoRepository: PhotoRepository
  private informationRepository: InformationRepository

  constructor(
    response: functions.Response,
    _firestore: FirebaseFirestore.Firestore
  ) {
    this.firestore = _firestore
    this.response = response
    this.userRepository = new UserRepository(_firestore)
    this.contestRepository = new ContestRepository(_firestore)
    this.userContestRepository = new UserContestRepository(_firestore)
    this.businessContestRepository = new BusinessUserRepository(_firestore)
    this.photoRepository = new PhotoRepository()
    this.informationRepository = new InformationRepository()
  }

  async onRequest(): Promise<void> {
    try {
      const [
        users,
        officialContests,
        userContests,
        businessContests,
        photos,
        informations
      ] = await Promise.all([
        this.userRepository.fetchAllUsers(),
        this.contestRepository.fetchAllContests(),
        this.userContestRepository.fetchAllContests(),
        this.businessContestRepository.fetchAllPublishedContests(),
        this.photoRepository.fetchLastPhotosWithRefs(
          this.firestore,
          this.maxPhotoUrlCount
        ),
        this.informationRepository.fetchAllInformations()
      ])

      const allUrls = [
        ...this.getStaticUrls(),
        ...this.getUserUrls(users),
        ...this.getOfficialContestUrls(officialContests),
        ...this.getUserContestUrls(userContests),
        ...this.getBusinessContestUrls(businessContests),
        ...this.getPhotoUrls(photos),
        ...this.getInformationUrls(informations)
      ]

      const sitemapStream = new SitemapStream({
        hostname: `https://${functions.config().root.domain}`
      })
      const sitemapData = await streamToPromise(
        Readable.from(allUrls).pipe(sitemapStream)
      )

      this.response.set('Cache-Control', 'public max-age=43200, s-maxage=86400')
      this.response.set('Content-Type', 'text/xml')
      this.response.status(200).end(sitemapData.toString())
    } catch (error) {
      console.error(error)
      this.response.status(500).send(error)
    }
  }

  private getStaticUrls(): SitemapItemLoose[] {
    const now = new Date().toISOString()
    const urls = [
      '/about',
      '/application-rules',
      '/business',
      '/faq',
      '/information',
      '/login',
      '/lp',
      '/mypage',
      '/privacy',
      '/signup',
      '/terms',
      '/timeline',
      '/contests/user',
      '/photo/latests',
      '/photo/new',
      '/products/ranking',
      '/app'
    ]
    return urls.map((url) => {
      return {
        url,
        lastmod: now
      }
    })
  }

  private getUserUrls(users: IUser[]): SitemapItemLoose[] {
    return users.map((user) => {
      return {
        url: `/user/${user.userId}`,
        img: user.userImageInfo?.path
          ? new ImageBuilder(user.userImageInfo?.path).getFullSizeUrl()
          : undefined
      }
    })
  }

  private getOfficialContestUrls(contests: IContest[]): SitemapItemLoose[] {
    return contests.map((contest) => {
      return {
        url: `/contest/${contest.contestId}`,
        img: contest.contestImageInfo?.path
          ? new ImageBuilder(contest.contestImageInfo.path).getFullSizeUrl()
          : undefined
      }
    })
  }

  private getBusinessContestUrls(
    contests: IBusinessContest[]
  ): SitemapItemLoose[] {
    return contests.map((contest) => {
      return {
        url: `/business-contest/${contest.contestId}`,
        img: contest.contestImageInfo?.path
          ? new ImageBuilder(contest.contestImageInfo.path).getFullSizeUrl()
          : undefined
      }
    })
  }

  private getUserContestUrls(contests: IUserContest[]): SitemapItemLoose[] {
    return contests.map((contest) => {
      return {
        url: `/user/${contest.publisher.userId}/contest/${contest.contestId}`,
        img: contest.contestImageInfo?.path
          ? new ImageBuilder(contest.contestImageInfo.path).getFullSizeUrl()
          : undefined
      }
    })
  }

  private getPhotoUrls(
    photos: {
      ref: FirebaseFirestore.DocumentReference
      data: IPhoto
    }[]
  ): SitemapItemLoose[] {
    return photos.map((photo) => {
      return {
        url: this.photoRepository.getPhotoUrlFromReference(
          photo.ref,
          photo.data
        ),
        img: new ImageBuilder(
          photo.data.photoImageInfo.path
        ).getMediumThumbnailUrl()
      }
    })
  }

  private getInformationUrls(informations: IInformation[]): SitemapItemLoose[] {
    return informations.map((information) => {
      return {
        url: `/information/${information.id}`
      }
    })
  }
}
