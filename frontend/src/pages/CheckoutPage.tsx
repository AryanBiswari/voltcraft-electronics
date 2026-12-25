import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  ShoppingCart,
  XCircle,
} from 'lucide-react';
import { EmptyState } from '../components/common/StateViews';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import {
  apiCheckout,
  apiGetDeliveryConfig,
  apiMockRazorpayCallback,
  apiVerifyRazorpayPayment,
} from '../lib/api';
import { formatCurrency } from '../lib/format';
import type { CheckoutResponse, DeliveryConfig } from '../types/order';
import styles from './CheckoutPage.module.css';

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayFailureResponse {
  error?: {
    description?: string;
    reason?: string;
  };
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: {
    name: string;
    email?: string;
    contact: string;
  };
  notes?: Record<string, string>;
  theme?: { color: string };
  config?: {
    display: {
      blocks: Record<string, { name: string; instruments: { method: string; flows?: string[] }[] }>;
      sequence: string[];
      preferences: { show_default_blocks: boolean };
    };
  };
  handler: (response: RazorpaySuccessResponse) => void;
  modal?: { ondismiss?: () => void };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: 'payment.failed', cb: (response: RazorpayFailureResponse) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutPage() {
  const { user } = useAuth();
  const { items, subtotal, clearCart } = useCart();
  const navigate = useNavigate();

  const [config, setConfig] = useState<DeliveryConfig>({
    allowedPincodes: ['110001', '110002', '110003', '110005', '110006', '110007', '110008', '110009'],
    deliveryFee: 49,
    freeDeliveryThreshold: 999,
    razorpayMode: 'MOCK',
  });

  const [customerName, setCustomerName] = useState(user?.name ?? '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone ?? '');
  const [customerEmail, setCustomerEmail] = useState(user?.email ?? '');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('New Delhi');
  const [pincode, setPincode] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [mockProcessing, setMockProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mockSession, setMockSession] = useState<CheckoutResponse | null>(null);

  useEffect(() => {
    apiGetDeliveryConfig()
      .then(setConfig)
      .catch(() => {
        // Keep safe defaults for UI display; backend enforces authoritative values
      });
  }, []);

  if (items.length === 0 && !mockSession) {
    return (
      <section className={`container ${styles.page}`}>
        <EmptyState
          title="Your cart is empty"
          message="Add products to your cart before proceeding to home delivery checkout."
          icon={<ShoppingCart size={28} />}
          action={
            <Link to="/products" className={styles.payBtn} style={{ width: 'auto' }}>
              Browse Products
            </Link>
          }
        />
      </section>
    );
  }

  const deliveryFee =
    subtotal >= config.freeDeliveryThreshold ? 0 : config.deliveryFee;
  const estimatedTotal = subtotal + deliveryFee;
  const pincodeValid =
    pincode.length === 6 && config.allowedPincodes.includes(pincode);

  const handleCheckoutSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!pincodeValid) {
      setError(
        `Delivery is not available for pincode ${pincode || '(empty)'}. Eligible pincodes: ${config.allowedPincodes.join(', ')}.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const session = await apiCheckout({
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        customer_email: customerEmail.trim() || undefined,
        address_line: addressLine.trim(),
        city: city.trim(),
        pincode: pincode.trim(),
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      });

      if (session.razorpay.mode === 'MOCK') {
        setMockSession(session);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        throw new Error('Could not load Razorpay Checkout SDK. Please check your internet connection.');
      }

      const rzp = new window.Razorpay({
        key: session.razorpay.keyId,
        amount: session.razorpay.amountPaise,
        currency: session.razorpay.currency,
        name: 'VoltCraft Electronics',
        description: `Order ${session.orderCode}`,
        order_id: session.razorpay.orderId,
        prefill: {
          name: session.customerName,
          email: session.customerEmail,
          contact: session.customerPhone,
        },
        notes: {
          order_code: session.orderCode,
        },
        theme: { color: '#2563eb' },
        // Highlight UPI (Intent, Collect & QR) first, then show default methods (Cards, NetBanking, Wallets)
        config: {
          display: {
            blocks: {
              upi_block: {
                name: 'Pay via UPI (GPay, PhonePe, Paytm, QR)',
                instruments: [{ method: 'upi', flows: ['intent', 'collect', 'qr'] }],
              },
            },
            sequence: ['block.upi_block'],
            preferences: {
              show_default_blocks: true,
            },
          },
        },
        handler: (response) => {
          setSubmitting(true);
          void apiVerifyRazorpayPayment(response)
            .then((res) => {
              if (res.paymentStatus === 'PAID') {
                clearCart();
              }
              const qs = new URLSearchParams({
                orderCode: res.orderCode,
                phone: res.phone,
                status: res.paymentStatus,
              });
              if (res.txnId) qs.set('txnId', res.txnId);
              navigate(`/order-result?${qs.toString()}`, { replace: true });
            })
            .catch((verifyErr: unknown) => {
              setError(
                verifyErr instanceof Error
                  ? verifyErr.message
                  : 'Payment verification failed. Please contact support if money was deducted.'
              );
            })
            .finally(() => {
              setSubmitting(false);
            });
        },
        modal: {
          ondismiss: () => {
            setError('Payment popup was closed before completing checkout. You can try again anytime.');
          },
        },
      });

      rzp.on('payment.failed', (failure) => {
        setError(
          failure.error?.description ||
            failure.error?.reason ||
            'Razorpay payment failed. Please try another UPI app or payment method.'
        );
      });

      rzp.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to initiate Razorpay checkout.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMockDecision = async (outcome: 'SUCCESS' | 'FAILURE') => {
    if (!mockSession) return;
    setMockProcessing(true);
    setError(null);
    try {
      const res = await apiMockRazorpayCallback(mockSession.razorpayOrderId, outcome);
      if (res.paymentStatus === 'PAID') {
        clearCart();
      }
      const qs = new URLSearchParams({
        orderCode: res.orderCode,
        phone: res.phone,
        status: res.paymentStatus,
      });
      if (res.txnId) qs.set('txnId', res.txnId);
      navigate(`/order-result?${qs.toString()}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment simulation failed.');
    } finally {
      setMockProcessing(false);
    }
  };

  // Simulated Razorpay UPI checkout screen when RAZORPAY_MOCK=true
  if (mockSession) {
    return (
      <section className={`container ${styles.page}`}>
        <div className={styles.mockCard}>
          <span className={styles.mockBadge}>Razorpay UPI Mock Mode (Dev Only)</span>
          <h1 className={styles.sectionTitle}>Complete UPI Payment Simulation</h1>
          <p className={styles.subtitle}>
            Order <strong>{mockSession.orderCode}</strong> created with authoritative server prices.
          </p>
          <div className={styles.mockAmount}>{formatCurrency(mockSession.totalAmount)}</div>
          <p className={styles.mockMeta}>
            Razorpay Order ID: {mockSession.razorpayOrderId}
          </p>

          {error && (
            <div className={styles.errorBanner} role="alert">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <div className={styles.mockActions}>
            <button
              type="button"
              onClick={() => void handleMockDecision('SUCCESS')}
              disabled={mockProcessing}
              className={styles.mockSuccessBtn}
            >
              {mockProcessing ? (
                <Loader2 size={16} className={styles.spin} />
              ) : (
                <CheckCircle2 size={18} />
              )}
              <span>Simulate Payment Success</span>
            </button>

            <button
              type="button"
              onClick={() => void handleMockDecision('FAILURE')}
              disabled={mockProcessing}
              className={styles.mockFailBtn}
            >
              <XCircle size={18} />
              <span>Simulate Payment Failure</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={`container ${styles.page}`}>
      <header className={styles.header}>
        <h1 className={styles.title}>Home Delivery Checkout</h1>
        <p className={styles.subtitle}>
          Prices and stock are verified directly with our database before opening Razorpay Checkout (UPI, QR, Cards &amp; NetBanking).
        </p>
      </header>

      <div className={styles.layout}>
        <div className={styles.card}>
          <h2 className={styles.sectionTitle}>Delivery Details</h2>

          {error && (
            <div className={styles.errorBanner} role="alert">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          <form className={styles.form} onSubmit={(e) => void handleCheckoutSubmit(e)}>
            <div className={styles.row}>
              <div className={styles.field}>
                <label htmlFor="co-name" className={styles.label}>
                  Full Name *
                </label>
                <input
                  id="co-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className={styles.input}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="co-phone" className={styles.label}>
                  Mobile Number *
                </label>
                <input
                  id="co-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  value={customerPhone}
                  onChange={(e) =>
                    setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                  }
                  className={styles.input}
                />
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor="co-email" className={styles.label}>
                Email (optional)
              </label>
              <input
                id="co-email"
                type="email"
                placeholder="you@example.com"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className={styles.input}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="co-address" className={styles.label}>
                Full Delivery Address *
              </label>
              <textarea
                id="co-address"
                required
                minLength={8}
                placeholder="House/Flat No., Street, Area, Landmark…"
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                className={styles.textarea}
              />
            </div>

            <div className={styles.row}>
              <div className={styles.field}>
                <label htmlFor="co-city" className={styles.label}>
                  City *
                </label>
                <input
                  id="co-city"
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className={styles.input}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="co-pincode" className={styles.label}>
                  Local Pincode *
                </label>
                <input
                  id="co-pincode"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  placeholder="110001"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className={styles.input}
                />
                {pincode.length === 6 ? (
                  pincodeValid ? (
                    <span className={styles.pincodeOk}>
                      Delivery available for {pincode}
                    </span>
                  ) : (
                    <span className={styles.pincodeErr}>
                      Not serviceable yet. Try: {config.allowedPincodes.slice(0, 4).join(', ')}
                    </span>
                  )
                ) : (
                  <span className={styles.pincodeHint}>
                    Eligible: {config.allowedPincodes.join(', ')}
                  </span>
                )}
              </div>
            </div>

            <button
              type="submit"
              className={styles.payBtn}
              disabled={submitting || !pincodeValid}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className={styles.spin} />
                  <span>Opening Razorpay…</span>
                </>
              ) : (
                <>
                  <CreditCard size={18} />
                  <span>
                    Pay {formatCurrency(estimatedTotal)} with Razorpay UPI
                    {config.razorpayMode === 'MOCK' ? ' (Mock)' : ''}
                  </span>
                </>
              )}
            </button>

            <p className={styles.secureNote}>
              <Lock size={13} />
              <span>Razorpay verified UPI / QR / Cards checkout with HMAC signature &amp; atomic stock protection</span>
            </p>
          </form>
        </div>

        <aside className={styles.card}>
          <h2 className={styles.sectionTitle}>Order Summary</h2>
          <div className={styles.summaryList}>
            {items.map((item) => (
              <div key={item.productId} className={styles.summaryItem}>
                <div>
                  <div className={styles.summaryItemName}>{item.name}</div>
                  <div className={styles.summaryItemQty}>Qty: {item.quantity}</div>
                </div>
                <strong>{formatCurrency(item.price * item.quantity)}</strong>
              </div>
            ))}
          </div>

          <hr className={styles.divider} />

          <div className={styles.totalLine}>
            <span>Subtotal</span>
            <strong>{formatCurrency(subtotal)}</strong>
          </div>
          <div className={styles.totalLine}>
            <span>Local Delivery</span>
            <strong>{deliveryFee === 0 ? 'FREE' : formatCurrency(deliveryFee)}</strong>
          </div>
          <div className={styles.grandTotal}>
            <span>Total</span>
            <span>{formatCurrency(estimatedTotal)}</span>
          </div>
        </aside>
      </div>
    </section>
  );
}
