import { GCPFunction, captureException } from '@sentry/serverless'
import { logger, config } from 'firebase-functions'
import { FirebaseConfig } from '../@types/firebaseConfig'
import { isDev, isTest } from '../firebaseConstant'
import { isEmulator } from '../functionConstant'
import { log } from 'firebase-functions/lib/logger'

export function logError(error: unknown) {
  if (isEmulator || isTest || isDev) {
    log(JSON.stringify(error))
    return
  }
  const firebaseConfig = config() as FirebaseConfig
  logger.error(error)
  GCPFunction.init({
    dsn: firebaseConfig.sentry.dsn,
    tracesSampleRate: 1.0
  })
  captureException(error)
}
