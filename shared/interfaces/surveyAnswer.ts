export interface ISurveyAnswer {
  readonly authId: string
  readonly contestReference: FirestoreDocumentReference
  readonly answerMap: Record<string, string>
  readonly createdAt: FirestoreTimestamp
  readonly updatedAt: FirestoreTimestamp
}
