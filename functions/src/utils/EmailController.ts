import sendGrid from '@sendgrid/mail'
import { config, logger } from 'firebase-functions'
import { VoteRepository } from '../useCase/vote/VoteRepository'
import admin from 'firebase-admin'
import { ImageBuilder } from './ImageBuilder'
import { defaultFunctions } from '../functionConstant'
import { firestore, auth } from '../firebaseConstant'
import { IPhoto } from '../shared-camecon/interfaces/photo'
import { IVote } from '../shared-camecon/interfaces/vote'
import { FirebaseConfig } from '../@types/firebaseConfig'
import { HttpsError } from 'firebase-functions/lib/providers/https'

export default defaultFunctions.pubsub
  .schedule('0 12 * * *') // cron設定：毎日AM12時に投票レポートのメールを送信する
  .timeZone('Asia/Tokyo')
  .onRun(async () => {
    await new EmailController(firestore, auth).sendVoteReportEmails()
  })

export class EmailController {
  private firestore: FirebaseFirestore.Firestore
  private readonly firebaseConfig: FirebaseConfig
  private auth: admin.auth.Auth

  constructor(_firestore: FirebaseFirestore.Firestore, _auth: admin.auth.Auth) {
    this.firestore = _firestore
    this.auth = _auth
    this.firebaseConfig = config() as FirebaseConfig
    sendGrid.setApiKey(this.firebaseConfig.sendgrid.key)
  }

  async sendVoteReportEmails() {
    const firebaseConfig = process.env['FIREBASE_CONFIG']
    if (!firebaseConfig) {
      throw new HttpsError('unknown', 'FIREBASE_CONFIG not found... ')
      return
    }
    const projectId = JSON.parse(firebaseConfig).projectId
    if (projectId !== 'camecon-product') {
      // Prodじゃない場合はメールを送信しない
      logger.info('This is development environment, no email will be sent')
      return
    }

    const voteRepository = new VoteRepository(this.firestore)
    const votesSinceYesterday =
      await voteRepository.getVotesSinceYesterdaySnapshot()
    if (votesSinceYesterday.empty) {
      // 昨日から投票一個もなかったのでメールは送らない（泣）
      logger.info('No votes found since yesterday')
      return
    }

    const votesPerUsers = await this.groupVotesPerUsers(votesSinceYesterday)
    await Promise.all(
      votesPerUsers.map(async (votesPerUser: [string, PhotoVotes[]]) => {
        await this.sendReport(votesPerUser)
      })
    )
  }

  async groupVotesPerUsers(
    votesSinceYesterday: FirebaseFirestore.QuerySnapshot
  ) {
    // Group by photo reference
    const photoVoteMap = {}
    votesSinceYesterday.docs.forEach((voteDocumentReference) => {
      const photoDocumentReference = voteDocumentReference.ref.parent.parent!
      if (!photoVoteMap[photoDocumentReference.id]) {
        photoVoteMap[photoDocumentReference.id] = []
      }
      photoVoteMap[photoDocumentReference.id].push(voteDocumentReference)
    })

    // Map to [Photo, Votes[]]
    const photoVotes: Array<[IPhoto, IVote[]]> = await Promise.all(
      Object.keys(photoVoteMap).map(async (entry: string) => {
        const voteSnapshots = photoVoteMap[entry]
        const photoDocumentReference = voteSnapshots[0].ref.parent.parent!
        const photoDocument = await photoDocumentReference.get()
        const photoEntity = photoDocument.data() as IPhoto
        const photoVotesTuple: [IPhoto, IVote[]] = [
          photoEntity,
          voteSnapshots.map((snapshot) => snapshot.data() as IVote)
        ]
        return photoVotesTuple
      })
    )

    // Group by authId
    const userPhotoVotesMap = {}
    photoVotes
      .filter(([photo, _votes]) => !!photo)
      .forEach(([photo, votes]) => {
        const authId = photo.authId
        if (!userPhotoVotesMap[authId]) {
          userPhotoVotesMap[authId] = []
        }
        userPhotoVotesMap[authId].push([photo, votes])
      })

    // Map to [string, [Photo, Votes[]]
    const emailPhotoVotes = await Promise.all(
      Object.keys(userPhotoVotesMap).map(async (authId: string) => {
        const userRecord = await this.auth.getUser(authId)
        const emailPhotoVotesTuple: [string | null, Array<PhotoVotes>] = [
          userRecord.email || null,
          userPhotoVotesMap[authId]
        ]
        return emailPhotoVotesTuple
      })
    )

    // Anonymousユーザはメールアドレスがnullなのでfilterする
    return emailPhotoVotes.filter((emailPhotoVote) => {
      return !!emailPhotoVote[0]
    })
  }

  async sendReport(votesReport: [string, PhotoVotes[]]) {
    const [email, items] = votesReport
    const voteReportItems: Array<VoteReportItem> = items.map(
      (photoVotes: PhotoVotes) => {
        const [photo, votes] = photoVotes
        return {
          photo_url: new ImageBuilder(
            photo.photoImageInfo.path
          ).getMediumThumbnailUrl(),
          photo_name: photo.photoTitle,
          vote_count: votes.length,
          voters: getVoters(votes)
        }
      }
    )
    const totalVotes = voteReportItems.reduce(
      (acc, current) => acc + current.vote_count,
      0
    )
    const emailBody = {
      to: email,
      from: 'noreply@camecon.me',
      templateId: this.firebaseConfig.sendgrid.templates.voteReport,
      asm: {
        groupId: Number(
          this.firebaseConfig.sendgrid.unsubscribeGroupId.voteReport
        )
      },
      dynamic_template_data: {
        total_vote: totalVotes,
        items: voteReportItems
      }
    }
    await sendGrid.send(emailBody)
  }
}

function getVoters(votes: IVote[]) {
  const maxDisplayedVotersCount = 3
  // 重複しているユーザーを消す
  const voters = votes.reduce((result: IVote[], current: IVote) => {
    return result.some((voter) => voter.authId === current.authId)
      ? result
      : [...result, current]
  }, [])
  // ユニークな投票者を最大3人表示するのでsliceし、mapを使って必要な情報のみ取得する
  const displayedVoters = voters
    .slice(0, maxDisplayedVotersCount)
    .map((voter) => {
      return {
        username: voter.username || '名無し',
        userId: voter.userId
      }
    })
  const remainingVoters = voters.length - displayedVoters.length
  return {
    displayed: displayedVoters,
    remainings: remainingVoters
  }
}

type VoteReportItem = {
  photo_url: string
  photo_name: string
  vote_count: number
}

type PhotoVotes = [IPhoto, IVote[]]
