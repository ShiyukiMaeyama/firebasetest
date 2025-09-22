export type BaseEntity<T> = {
  readonly id: string
  readonly referencePath: string
} & T
export function getBaseEntity<T>(
  doc: FirestoreDocumentSnapshot
): BaseEntity<T> {
  return {
    ...(doc.data() as T),
    ...{ id: doc.id, referencePath: doc.ref.path }
  }
}
