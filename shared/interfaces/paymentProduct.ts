import { UserRole } from '../types/userRole'
import { IPrice } from './price'

// cf: https://github.com/stripe/stripe-firebase-extensions/blob/master/firestore-stripe-subscriptions/functions/src/interfaces.ts
export interface IPaymentProduct {
  /**
   * Whether the product is currently available for purchase.
   */
  active: boolean
  /**
   * The product's name, meant to be displayable to the customer. Whenever this product is sold via a subscription, name will show up on associated invoice line item descriptions.
   */
  name: string
  /**
   * The product's description, meant to be displayable to the customer. Use this field to optionally store a long form explanation of the product being sold for your own rendering purposes.
   */
  description: string | null
  /**
   * The role that will be assigned to the user if they are subscribed to this plan.
   */
  role: UserRole | null
  /**
   * A list of up to 8 URLs of images for this product, meant to be displayable to the customer.
   */
  images: Array<string>
  /**
   * A list of Prices for this billing product.
   */
  prices?: Array<IPrice>

  /**
   * Metadata properties
   */
  metadata: {
    [name: string]: string
  }

  /**
   * Any additional properties
   */
  [propName: string]: any
}
