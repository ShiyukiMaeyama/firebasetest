export const onboardingProgressStatuses = {
  Undone: 'Undone',
  Done: 'Done',
  DoneAndClearShown: 'DoneAndClearShown'
} as const
export type OnboardingProgressStatus =
  (typeof onboardingProgressStatuses)[keyof typeof onboardingProgressStatuses]

export type OnboardingProgress = {
  readAbout: OnboardingProgressStatus
  signup: OnboardingProgressStatus
  readContest: OnboardingProgressStatus
  readPhoto: OnboardingProgressStatus
  installApp: OnboardingProgressStatus
}

export type OnboardingProgressKey = keyof OnboardingProgress
