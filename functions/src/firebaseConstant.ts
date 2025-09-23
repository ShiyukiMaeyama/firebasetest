import admin from 'firebase-admin'
import * as FirestoreKey from './firestoreKeys'
import { dayjs } from './utils/dayjs'

if (
  !process.env.FIREBASE_CONFIG ||
  !process.env.GOOGLE_APPLICATION_CREDENTIALS
) {
  const envPath = `../env/${process.env.GCLOUD_PROJECT || 'camecon-dev'}.env`
  const dotenv = require('dotenv')
  dotenv.config({ path: envPath })
}
const firebaseConfig = process.env.FIREBASE_CONFIG
if (!firebaseConfig) {
  throw Error('FIREBASE_CONFIG not found... ')
}
export const firebaseConfigJson = JSON.parse(firebaseConfig)
export const isDev = firebaseConfigJson.projectId !== 'camecon-product'
const setting: FirebaseFirestore.Settings = {
  timestampsInSnapshots: true
}
export let _isTest = false
if (process.env.FIRESTORE_EMULATOR_HOST || process.env.UNIT_TEST) {
  if (!process.env.FIRESTORE_EMULATOR_HOST) {
    process.env.FIRESTORE_EMULATOR_HOST = '0.0.0.0:8080'
  }
  if (!process.env.FIRESTORE_EMULATOR_HOST) {
    process.env.FIRESTORE_EMULATOR_HOST = '0.0.0.0:9099'
  }
  setting.host = process.env.FIRESTORE_EMULATOR_HOST
  setting.ssl = false
  _isTest = true
}
export const isTest = _isTest
if (isDev) {
  const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST
  if (firestoreHost) {
    console.log(
      `FunctionsはFirestoreエミュレータの ${firestoreHost} に接続しています。`
    )
  } else {
    console.log('FunctionsはFirestoreエミュレータに接続していません。')
  }
}
if (!admin.apps.length) {
  if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    throw Error('GOOGLE_APPLICATION_CREDENTIALS not found... ')
  }
  admin.initializeApp({
    credential: admin.credential.applicationDefault(),
    databaseURL: firebaseConfigJson.databaseURL,
    projectId: firebaseConfigJson.projectId,
    storageBucket: firebaseConfigJson.storageBucket
  })
}

export const credential = admin.credential.applicationDefault()
export const storage = admin.storage()
export const bucket = storage.bucket()
export const firestore = admin.firestore()
export const auth = admin.auth()
export type UserIdentifier = admin.auth.UserIdentifier
firestore.settings(setting)

const root = firestore
export const migrationCollection = root.collection('migrations')
export const seriesCollectionGroup = firestore.collectionGroup(
  FirestoreKey.Series
)
export const productsCollection = root.collection(FirestoreKey.Products)
export const scrapeCollection = root.collection('scrapes')
export const usersCollection = root.collection(FirestoreKey.Users)
export const brandsCollection = root.collection(FirestoreKey.Brands)
export const fcmTokensCollection = root.collection(FirestoreKey.FcmTokens)
export function seriesCollection(
  brandReference: admin.firestore.DocumentReference
): admin.firestore.CollectionReference {
  return brandReference.collection(FirestoreKey.Series)
}
export const batch = admin.firestore().batch()
export const remoteConfig = admin.remoteConfig()
export function toDateFromTimestamp(timestamp: FirestoreTimestamp): Date {
  if (timestamp instanceof admin.firestore.Timestamp) {
    return timestamp.toDate()
  }
  if (timestamp instanceof admin.firestore.FieldValue) {
    return new Date()
  }
  return timestamp
}
export default root
export function didExecuted(
  updatedAt: FirestoreTimestamp,
  executeTime: Date
): boolean {
  return (
    dayjs(toDateFromTimestamp(updatedAt)).diff(executeTime, 'milliseconds') >= 0
  )
}

export const MaxChunkSizeForInQuery = 10
