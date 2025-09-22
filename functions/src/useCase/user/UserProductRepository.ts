import { firestore } from '../../firebaseConstant'
import * as FirestoreKey from '../../firestoreKeys'
import { IProduct } from '../../shared-camecon/interfaces/product'

export class UserProductRepository {
  private defaultProductQueryLimit = 5
  private userProductsCollection: FirebaseFirestore.CollectionReference

  constructor(authId: string) {
    this.userProductsCollection = firestore
      .collection(FirestoreKey.Users)
      .doc(authId)
      .collection(FirestoreKey.UserProducts)
  }

  async fetchUserProducts(
    limit: number = this.defaultProductQueryLimit
  ): Promise<
    {
      productId: string
      product: IProduct
    }[]
  > {
    const snapshot = await this.userProductsCollection
      .orderBy('updatedAt', 'desc')
      .limit(limit)
      .get()

    return snapshot.docs.map((doc) => {
      return {
        productId: doc.id,
        product: doc.data() as IProduct
      }
    })
  }

  async fetchRandomUserProduct(): Promise<{
    productId: string
    product: IProduct
  } | null> {
    const userProducts = await this.fetchUserProducts()
    if (!userProducts.length) {
      return null
    }
    return userProducts[Math.floor(Math.random() * userProducts.length)]
  }
}
