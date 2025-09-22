export interface ISurveyBase {
  readonly inputType: 'free' | 'closedQuestion'
  readonly questionBody: string
  readonly order: number
  readonly surveyId?: string
}

export interface ISurvey extends ISurveyBase {
  readonly createdAt: FirestoreTimestamp
  readonly updatedAt: FirestoreTimestamp
}
