import * as admin from 'firebase-admin'
import FirebaseFirestore = admin.firestore
import * as FirestoreKey from '../firestoreKeys'
import { md5 } from '../utils/hash'

export default class TagRepository {
  private readonly collection: FirebaseFirestore.CollectionReference

  constructor(firestore: FirebaseFirestore.Firestore) {
    this.collection = firestore.collection(FirestoreKey.Tags)
  }

  increaseCountInBatch(batch: FirebaseFirestore.WriteBatch, tagName: string) {
    const docId = md5(tagName)
    batch.set(
      this.collection.doc(docId),
      { tagName, photoCount: FirebaseFirestore.FieldValue.increment(1) },
      { merge: true }
    )
  }

  decreaseCountInBatch(batch: FirebaseFirestore.WriteBatch, tagName: string) {
    const docId = md5(tagName)
    batch.update(this.collection.doc(docId), {
      photoCount: FirebaseFirestore.FieldValue.increment(-1)
    })
  }
}
