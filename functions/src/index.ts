import * as admin from 'firebase-admin'
admin.initializeApp()

const contestFunctions: { [key: string]: string } = {
  onPendingContestCreated: './useCase/contest/PendingContestCreateController',
  onPendingContestUpdated: './functions/onPendingContestUpdated',
  onBusinessContestVoteCreated: './functions/onBusinessContestVoteCreated',
  onBusinessContestCreated: './functions/onBusinessContestCreated',
  onBusinessContestUpdated: './functions/onBusinessContestUpdated',
  onBusinessContestDeleted: './functions/onBusinessContestDeleted',
  onOfficialContestPhotoCreated: './functions/onOfficialContestPhotoCreated',
  onOfficialContestPhotoUpdated: './functions/onOfficialContestPhotoUpdated',
  onOfficialContestLikeCreated: './functions/onOfficialContestLikeCreated',
  onUserContestPhotoCreated: './functions/onUserContestPhotoCreated',
  onUserContestPhotoUpdated: './functions/onUserContestPhotoUpdated',
  onUserContestLikeCreated: './functions/onUserContestLikeCreated',
  onBusinessContestPhotoCreated: './functions/onBusinessContestPhotoCreated',
  onBusinessContestPhotoUpdated: './functions/onBusinessContestPhotoUpdated',
  onOfficialContestPhotoDeleted: './functions/onOfficialContestPhotoDeleted',
  onBusinessContestPhotoDeleted: './functions/onBusinessContestPhotoDeleted',
  onBusinessContestLikeCreated: './functions/onBusinessContestLikeCreated',
  onUserContestPhotoDeleted: './functions/onUserContestPhotoDeleted',
  onUserPhotoUpdated: './useCase/photo/UserPhotoUpdateController',
  deleteUserPhotoCallable: './useCase/scripts/ScriptController',
  onUserContestVoteCreated: './functions/onUserContestVoteCreated',
  onVoteCreated: './functions/onVoteCreated',
  onCommentCreated: './functions/onCommentCreated',
  onCommentUpdated: './functions/onCommentUpdated',
  onPhotoDownloadRequestCreated: './functions/onPhotoDownloadRequestCreated',
  onPhotoDownloadRequestV2Created:
    './functions/onPhotoDownloadRequestV2Created',
  onCronNewContestNotify: './functions/onCronNewContestNotify',
  onCronPopularUserContestNotify: './functions/onCronPopularUserContestNotify',
  onCronFinishedContestsNotify: './functions/onCronFinishedContestsNotify',
  onCronUpdateContestStats: './functions/onCronUpdateContestStats',
  onCronUpdateCampaignStatus: './functions/onCronUpdateCampaignStatus',
  onBotVoteTriggerCreated: './functions/onBotVoteTriggerCreated',
  onBusinessContestParticipantCreated:
    './functions/onBusinessContestParticipantCreated',
  onOfficialContestParticipantCreated:
    './functions/onOfficialContestParticipantCreated',
  onUserContestParticipantCreated: './functions/onUserContestParticipantCreated'
}
const requestFunctions: { [key: string]: string } = {
  onRequestContest: './useCase/contest/ContestController',
  onRequestPhoto: './useCase/photo/PhotoRequestController',
  onRequestUserContest: './functions/onRequestUserContest',
  onRequestUserPhoto: './functions/onRequestUserPhoto',
  onRequestUser: './useCase/user/UserRequestController',
  onRequestResizedImage: './functions/onRequestResizedImage',
  onRequestInformation: './functions/onRequestInformation',
  onRequestProduct: './functions/onRequestProduct',
  onRequestSitemap: './functions/onRequestSitemap',
  onRequestBusinessUser: './useCase/business/BusinessUserRequestController',
  onRequestSignInWithApple: './functions/onRequestSignInWithApple',
  onRequestInformationCreated: './functions/onRequestInformationCreated'
}
const callFunctions: { [key: string]: string } = {
  onCallGenerateClarifaiTags: './functions/onCallGenerateClarifaiTags'
}
const messageFunctions: { [key: string]: string } = {
  onConversationMessageCreated: './functions/onConversationMessageCreated'
}
const userFunctions: { [key: string]: string } = {
  onFollowerCreated: './functions/onFollowerCreated',
  onFollowerDeleted: './functions/onFollowerDeleted',
  onCronAwardCheck: './functions/onCronAwardCheck',
  onCronUpdateProductWeeklyUsage: './functions/onCronUpdateProductWeeklyUsage',
  onCronUpdateUserRanking: './functions/onCronUpdateUserRanking',
  addUserVoteAsLoginBonus: './functions/addUserVoteAsLoginBonus',
  onRoleWrote: './useCase/role/RoleController',
  onCronSendVoteReportEmail: './utils/EmailController',
  onCallFetchUsersEmails: './functions/onCallFetchUsersEmails',
  onCallSearchUsers: './functions/onCallSearchUsers',
  onCallUserToggleAdmin: './functions/onCallUserToggleAdmin',
  onCallBusinessAccessibleUser: './functions/onCallBusinessAccessibleUser',
  onSubscriptionCreated: './functions/onSubscriptionCreated',
  onSubscriptionUpdated: './functions/onSubscriptionUpdated',
  onBusinessUserUpdated: './functions/onBusinessUserUpdated',
  signupBusinessUser: './functions/signupBusinessUser',
  onCallAuth: './functions/onCallAuth',
  onReportCreated: './functions/onReportCreated',
  onCronBackupFirestore: './batch/BackupController',
  onCronProductPhotosNotify: './functions/onCronProductPhotosNotify',
  onCronNotifyInactiveUsers: './functions/onCronNotifyInactiveUsers',
  onCronDeleteExpiredArchivedUsers:
    './functions/onCronDeleteExpiredArchivedUsers',
  onUserDeleted: './functions/onUserDeleted',
  onUserCreated: './functions/onUserCreated',
  onUserUpdated: './functions/onUserUpdated',
  onCallAppleRefreshToken: './functions/onCallAppleRefreshToken',
  onArchivedUserCreated: './functions/onArchivedUserCreated',
  onBusinessFollowerCreated: './functions/onBusinessFollowerCreated',
  onBusinessFollowerDeleted: './functions/onBusinessFollowerDeleted',
  onVotedPhotoCreated: './functions/onVotedPhotoCreated'
}

function setExports(functions: { [key: string]: string }, rootKey: string) {
  exports[rootKey] = {}
  Object.keys(functions)
    .filter((name) => {
      return !process.env.FUNCTION_NAME || process.env.FUNCTION_NAME === name
    })
    .forEach((name) => {
      exports[rootKey][name] = require(functions[name]).default
    })
}

// 定義した内容をexportsに追加する
setExports(contestFunctions, 'contest')
setExports(requestFunctions, 'request')
setExports(userFunctions, 'user')
setExports(callFunctions, 'call')
setExports(messageFunctions, 'message')
