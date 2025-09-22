export const surveyClosedQuestionOptions = ['Yes', 'No', 'NoReply'] as const
export type SurveyClosedQuestionOption =
  (typeof surveyClosedQuestionOptions)[number]
