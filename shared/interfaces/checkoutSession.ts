export interface ICheckoutSession {
  mode?: 'subscription' | 'payment' | string // default: 'subscription'
  price?: string
  success_url: string
  cancel_url: string
  quantity?: number // default: 1
  // payment_method_types?: Stripe.Checkout.SessionCreateParams.PaymentMethodType[] // default: ['card']
  metadata?: { [key: string]: any } // default: {}
  tax_rates?: Array<string> // default: []
  allow_promotion_codes?: boolean // default: false
  trial_from_plan?: boolean // default: true
  // line_items?: Stripe.Checkout.SessionCreateParams.LineItem[]
  // billing_address_collection?: Stripe.Checkout.SessionCreateParams.BillingAddressCollection // default: 'required',
  collect_shipping_address?: boolean // default: false,
  // locale?: Stripe.Checkout.SessionCreateParams.Locale // default: 'auto',
  promotion_code?: string
  client_reference_id?: string
  sessionId?: string
  error?: {
    message: string
  }
}
