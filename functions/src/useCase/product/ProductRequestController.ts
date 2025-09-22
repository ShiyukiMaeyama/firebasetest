import * as functions from 'firebase-functions'
import { HtmlBuilder } from '../../utils/HtmlBuilder'
import ProductRepository from '../../repository/productRepository'
import { BaseRequestController } from '../BaseRequestController'
import { IProduct } from '../../shared-camecon/interfaces/product'
import { timestampToDate } from '../../utils/timeUtils'

export class ProductRequestController extends BaseRequestController {
  private readonly productId: string
  private readonly repository: ProductRepository

  constructor(
    exrequest: functions.https.Request,
    response: functions.Response,
    _firestore: FirebaseFirestore.Firestore
  ) {
    super(exrequest, response, _firestore)
    this.repository = new ProductRepository(this.firestore)
    // cf: https://dev.camecon.me/products/ozqHfNiWAXg27VfauAef
    const [, , productId] = exrequest.path.split('/')
    this.productId = productId
  }

  async onRequest() {
    if (!this.productId) {
      this.response.status(404).send('not found')
      return
    }
    this.response.set('Cache-Control', 'public max-age=43200, s-maxage=86400')
    try {
      const product = await this.repository.fetchProduct(this.productId)
      if (!product) {
        this.response.status(404).send('not exists')
        return
      }
      const html = this.createContestHtml(product)
      this.setResponse(html)
    } catch (error) {
      console.error('Error!!! ' + error)
      this.response.status(500).send(error)
    }
  }

  private createContestHtml(product: IProduct): string {
    const title = `${product.productName} / ${product.makerBrand} を使って撮影された写真一覧`
    const countDescription = product.totalUseCount
      ? `写真が${product.totalUseCount}枚！`
      : '写真一覧！'
    const description = `「${product.makerBrand} ${product.productName}」を使って撮影された${countDescription}気軽に投稿できるフォトコンテストサイトCamecon(カメコン)の写真をチェック。${product.productName}の価格・カラーバリエーション・スペックなどの情報をはじめ、実際に撮影された写真も豊富に掲載！`
    return HtmlBuilder.ogpHtml({
      lastUpdatedAt: timestampToDate(product.updatedAt),
      ogpImageInfo: product.mainImage || null,
      pageUrl: this.pageUrl,
      nuxtPageUrl: this.nuxtPageUrl,
      title,
      description
    })
  }
}
