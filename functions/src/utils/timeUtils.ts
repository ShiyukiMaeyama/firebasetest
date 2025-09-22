import dayjs, { ManipulateType, OpUnitType } from 'dayjs'
import { firestore } from 'firebase-admin'

export function timestampToDate(timestamp: FirestoreTimestamp): Date {
  if (timestamp instanceof firestore.Timestamp) {
    return timestamp.toDate()
  }
  if (timestamp instanceof firestore.FieldValue) {
    return new Date()
  }
  return timestamp
}

export function timestampToDayjs(timestamp: FirestoreTimestamp): dayjs.Dayjs {
  return dayjs(timestampToDate(timestamp))
}

export function addTimestamp({
  timestamp = createTimestamp(),
  value = 0,
  unit = undefined
}: {
  timestamp?: FirestoreTimestamp
  value?: number
  unit?: ManipulateType
} = {}): firestore.Timestamp {
  return createTimestamp(timestampToDayjs(timestamp).add(value, unit).toDate())
}

export function createTimestamp(date: Date = new Date()): firestore.Timestamp {
  return firestore.Timestamp.fromDate(date)
}
