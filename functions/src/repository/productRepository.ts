import * as admin from 'firebase-admin'
import { IPhoto } from '../shared-camecon/interfaces/photo'
import { IProduct } from '../shared-camecon/interfaces/product'
import * as FirestoreKey from '../firestoreKeys'

export default class ProductRepository {
  private productLastPhotoCount = 3
  readonly firestore: FirebaseFirestore.Firestore
  readonly productsCollection: FirebaseFirestore.CollectionReference

  constructor(_firestore: FirebaseFirestore.Firestore) {
    this.firestore = _firestore
    this.productsCollection = this.firestore.collection(FirestoreKey.Products)
  }

  /**
   * 指定した商品を取得
   * @param productId
   */
  async fetchProduct(productId: string): Promise<IProduct | null> {
    const snapshot = await this.productsCollection.doc(productId).get()
    if (!snapshot.exists) {
      return null
    }
    return snapshot.data() as IProduct
  }

  incrementTotalUseCountInBatch(payload: {
    batch: FirebaseFirestore.WriteBatch
    productReference: FirebaseFirestore.DocumentReference
    productData: IProduct
    photoData: IPhoto
  }): void {
    // 投稿するコンテストがプライベートでない場合、投稿された写真のImageInfoでproductの最後に投稿された写真のArrayを更新
    const productLastPostedPhotos = payload.productData.lastPostedPhotos || []
    const lastPostedPhotos: IPhoto[] = payload.photoData.contest.isPrivate
      ? productLastPostedPhotos
      : [payload.photoData, ...productLastPostedPhotos].splice(
          0,
          this.productLastPhotoCount
        )

    payload.batch.update(payload.productReference, {
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      totalUseCount: admin.firestore.FieldValue.increment(1),
      lastPostedPhotos
    })
  }

  async resetProductsWithWeeklyUsedCount() {
    await this.firestore.runTransaction(async (transaction) => {
      const productWithweeklyUsedCountQuery = this.productsCollection.where(
        'weeklyUsedCount',
        '!=',
        0
      )

      const productSnapshot = await transaction.get(
        productWithweeklyUsedCountQuery
      )
      productSnapshot.docs.forEach((doc) =>
        transaction.update(doc.ref, {
          weeklyUsedCount: 0
        })
      )
    })
  }
}
