export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUND_REVIEW';

export type OrderStatus =
  | 'PLACED'
  | 'CONFIRMED'
  | 'PACKED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

export interface DeliveryConfig {
  allowedPincodes: string[];
  deliveryFee: number;
  freeDeliveryThreshold: number;
  razorpayMode: 'MOCK' | 'RAZORPAY';
}

export interface CheckoutPayload {
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  address_line: string;
  city: string;
  pincode: string;
  items: { productId: string; quantity: number }[];
}

export interface CheckoutResponse {
  orderId: string;
  orderCode: string;
  razorpayOrderId: string;
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  razorpay: {
    mode: 'MOCK' | 'RAZORPAY';
    keyId: string;
    orderId: string;
    amountPaise: number;
    currency: 'INR';
  };
}

export interface VerifyPaymentResponse {
  orderCode: string;
  phone: string;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  merchantTransactionId: string;
  txnId: string | null;
  alreadyPaid: boolean;
}

export type MockCallbackResponse = VerifyPaymentResponse;

export interface TrackedOrderItem {
  product_id: string;
  name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface TrackedOrder {
  order_code: string;
  customer_name: string;
  customer_phone: string;
  address_line: string;
  city: string;
  pincode: string;
  subtotal: number;
  delivery_fee: number;
  total_amount: number;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  paytm_order_id: string | null;
  paytm_txn_id: string | null;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
  items: TrackedOrderItem[];
}
