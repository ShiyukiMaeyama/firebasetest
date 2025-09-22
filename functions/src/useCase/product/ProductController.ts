import { firestore } from '../../firebaseConstant'
import ProductRepository from '../../repository/productRepository'
import moment from 'moment-timezone'
import { PhotoRepository } from '../photo/PhotoRepository'
import admin from 'firebase-admin'

moment.tz.setDefault('Asia/Tokyo')

export default class ProductController {
  private productRepository: ProductRepository
  private photoRepository: PhotoRepository

  constructor() {
    this.productRepository = new ProductRepository(firestore)
    this.photoRepository = new PhotoRepository()
  }

  async onCronUpdateProductWeeklyUsageCall() {
    // すでに weeklyUsedCount が設定されている商品をリセット
    await this.productRepository.resetProductsWithWeeklyUsedCount()

    // １週間分の写真を取得
    const lastWeekDate = moment().startOf('day').subtract(1, 'week').toDate()
    const allPhotosSinceLastWeek =
      await this.photoRepository.fetchAllPhotosAfterDate(
        firestore,
        lastWeekDate
      )

    // 使われたプロダクトと使われた回数をMapに集める
    const productUseCountMap = {}
    allPhotosSinceLastWeek.forEach((photo) => {
      const cameraReference = photo.exif?.cameraReference
      const lensReference = photo.exif?.lensReference

      if (cameraReference) {
        const currentCount = productUseCountMap[cameraReference.path]
        productUseCountMap[cameraReference.path] = currentCount
          ? currentCount + 1
          : 1
      }

      if (lensReference) {
        const currentCount = productUseCountMap[lensReference.path]
        productUseCountMap[lensReference.path] = currentCount
          ? currentCount + 1
          : 1
      }
    })

    // プロダクトのweeklyUsedCountを更新するためのcallbacksを作成
    const batchOperations = Object.keys(productUseCountMap).map(
      (productPath: string) => (batch: FirebaseFirestore.WriteBatch) => {
        batch.update(firestore.doc(productPath), {
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          weeklyUsedCount: productUseCountMap[productPath]
        })
      }
    )

    /**
     * 500 operation以上でも問題ないように、operationsを250ずつ実行していく
     * (FieldValueが含まれているため毎回2 operationsがカウントされる)
     **/
    while (batchOperations.length) {
      const batch = firestore.batch()
      batchOperations.splice(0, 250).forEach((operation) => operation(batch))
      await batch.commit()
    }
  }
}
