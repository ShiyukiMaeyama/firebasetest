// batchは500件の処理までしか実行できない。もしそれ以上あった場合、エラーになるので、そうならないように500件ずつ実行する
export async function commitInfiniteBatch(
  firestore: FirebaseFirestore.Firestore,
  batchOperations: BatchOperation[],
  batchSize: number = 500
): Promise<void> {
  while (batchOperations.length) {
    const batch = firestore.batch()
    batchOperations
      .splice(0, batchSize)
      .forEach((operation) => operation(batch))
    await batch.commit()
  }
}

export const chunk = <T extends any[]>(array: T, size: number): T[] =>
  array.reduce(
    (newarr, _, i) =>
      i % size ? newarr : [...newarr, array.slice(i, i + size)],
    []
  )

export type BatchOperation = (batch: FirebaseFirestore.WriteBatch) => void
