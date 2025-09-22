import * as functions from 'firebase-functions'

const secrets = [
  'MEILISEARCH_URL',
  'MEILISEARCH_API_KEY',
  'CLARIFAI_TOKEN',
  'CLARIFAI_USER_ID',
  'CLARIFAI_APP_ID'
]

const defaultRunOptions: functions.RuntimeOptions = {
  timeoutSeconds: 60,
  memory: '256MB',
  secrets
}

export const defaultFunctions = functions
  .region('asia-northeast1')
  .runWith(defaultRunOptions)

export const asiaFunctionsXL = functions.region('asia-northeast1').runWith({
  timeoutSeconds: 540,
  memory: '1GB',
  secrets
})

export const asiaFunctions8Gb = functions.region('asia-northeast1').runWith({
  timeoutSeconds: 540,
  memory: '8GB',
  secrets
})

// Hostingで使う場合はus-centralでないと動かないので下記リージョンでのCFを使用する
export const usCentralFunctions = functions
  .region('us-central1')
  .runWith(defaultRunOptions)

export const usCentralFunctionsXXL = functions.region('us-central1').runWith({
  timeoutSeconds: 300,
  memory: '2GB'
})

export const usCentralFunctions8Gb = functions.region('us-central1').runWith({
  timeoutSeconds: 300,
  memory: '8GB'
})
export const isEmulator =
  !!process.env.FUNCTIONS_EMULATOR || !!process.env.FIRESTORE_EMULATOR_HOST
