export type FirebaseConfigSendGrid = {
  key: string
  unsubscribeGroupId: {
    voteReport: string
    contestReview: string
    contestFinished: string
    inactiveUsers: string
    messageReceived: string
  }
  templates: {
    voteReport: string
    contestReview: string
    contestFinished: string
    inactiveUsers: string
    photoDownloadRequest: string
    messageReceived: string
  }
}

export type FirebaseConfigRoot = {
  version: string
  imageDomain: string
  adminDomain: string
  domain: string
  appName: string
  botAuthIds: string[]
}

export type FirebaseConfigStripe = {
  team_plan_product_ids: string
}

export type FirebaseConfigFBTools = {
  token: string
}

export type FirebaseConfigCloudflare = {
  apiKey: string
}

export type FirebaseConfigSlack = {
  contestWebhookUrl: string
  reportWebhookUrl: string
}

export type FirebaseConfigClarifai = {
  pat: string
  userId: string
  appId: string
}

export type FirebaseConfigMicrocms = {
  apiKey: string
  serviceId: string
  webhookAuth: string
}

export type FirebaseConfigSentry = {
  dsn: string
}

export type FirebaseConfigApple = {
  appleIdAPIUrl: string
  clientSecret: string
  teamId: string
  clientId: string
  keyId: string
  privateKey: string
}

export type FirebaseConfig = {
  root: FirebaseConfigRoot
  sendgrid: FirebaseConfigSendGrid
  fbtools: FirebaseConfigFBTools
  cloudflare: FirebaseConfigCloudflare
  slack: FirebaseConfigSlack
  microcms: FirebaseConfigMicrocms
  stripe: FirebaseConfigStripe
  sentry: FirebaseConfigSentry
  apple: FirebaseConfigApple
}
