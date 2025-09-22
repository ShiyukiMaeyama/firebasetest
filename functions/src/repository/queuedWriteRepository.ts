import { TBotVoteTrigger } from '../shared-camecon/interfaces/botVoteTrigger'
import { timestampToDayjs } from '../utils/timeUtils'
import { FirebaseFirestore } from '@firebase/firestore-types'
import { BotVoteTriggers, QueuedWrites } from '../firestoreKeys'
import { TQueuedWrite } from '../shared-camecon/interfaces/queuedWrite'
import { randomInt } from 'crypto'
import admin from 'firebase-admin'

export class QueuedWriteRepository {
  private readonly maxVoteIntervalMinutes = 59
  constructor(
    private readonly firestore: FirebaseFirestore.Firestore,
    private readonly queuedWriteCollection: FirebaseFirestore.CollectionReference = firestore.collection(
      QueuedWrites
    )
  ) {}

  /**
   * BOTユーザ一覧から次回のアカウントを選択して次回のタイミングをセットしておく
   * @param trigger
   * @param botAuthIds
   */
  async setNextBotVoteTrigger(
    trigger: TBotVoteTrigger,
    botAuthIds: string[]
  ): Promise<void> {
    const botIndex = botAuthIds.findIndex(
      (value) => value === trigger.botAuthId
    )
    const nextHour = timestampToDayjs(trigger.createdAt)
      .add(1, 'hour')
      .startOf('hour')
    const minute = randomInt(this.maxVoteIntervalMinutes)
    const nextTriggerDate = nextHour.add(minute, 'minute').toDate()
    const notFoundIndex = -1
    const nextAuthId =
      botIndex !== notFoundIndex && botAuthIds.length > botIndex + 1
        ? botAuthIds[botIndex + 1]
        : botAuthIds[0]
    const nextTriggeredAt = admin.firestore.Timestamp.fromDate(nextTriggerDate)
    const nextTrigger: TBotVoteTrigger = {
      createdAt: nextTriggeredAt,
      updatedAt: nextTriggeredAt,
      botAuthId: nextAuthId
    }
    const data: TQueuedWrite = {
      state: 'PENDING',
      deliverTime: nextTriggeredAt,
      data: nextTrigger,
      collection: BotVoteTriggers,
      serverTimestampFields: ['createdAt', 'updatedAt']
    }
    await this.queuedWriteCollection.add(data)
  }
}
